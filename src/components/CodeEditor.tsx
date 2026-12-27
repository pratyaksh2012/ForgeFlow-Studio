import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, dropCursor, rectangularSelection, crosshairCursor } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { defaultHighlightStyle, foldGutter, foldKeymap, indentOnInput, bracketMatching, syntaxHighlighting, HighlightStyle, indentUnit } from '@codemirror/language';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { searchKeymap, highlightSelectionMatches, openSearchPanel } from '@codemirror/search';
import { closeBrackets, closeBracketsKeymap, autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { linter, lintGutter, type Diagnostic as CMDiagnostic } from '@codemirror/lint';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { tags as t } from '@lezer/highlight';
import {
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  FileType,
  Search,
  Sparkles,
  WrapText,
  X,
} from 'lucide-react';
import type { Diagnostic, EditorSettings, FileLanguage, ProjectFile } from '../types/ide';
import { getFileAccentColor } from '../utils/fileIcons';

const darkSyntax = HighlightStyle.define([
  { tag: t.keyword, color: '#c084fc', fontWeight: '500' },
  { tag: [t.name, t.deleted, t.character, t.macroName], color: '#e2e8f0' },
  { tag: [t.propertyName], color: '#7dd3fc' },
  { tag: [t.function(t.variableName), t.labelName], color: '#60a5fa' },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: '#f59e0b' },
  { tag: [t.definition(t.name), t.separator], color: '#cbd5e1' },
  { tag: [t.typeName, t.className, t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: '#fbbf24' },
  { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp], color: '#22d3ee' },
  { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
  { tag: t.strong, fontWeight: '700' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.heading, fontWeight: '700', color: '#60a5fa' },
  { tag: [t.atom, t.bool, t.special(t.variableName)], color: '#f472b6' },
  { tag: [t.processingInstruction, t.string, t.inserted], color: '#34d399' },
  { tag: t.invalid, color: '#f87171', textDecoration: 'underline' },
  { tag: t.tagName, color: '#f472b6' },
  { tag: t.attributeName, color: '#93c5fd' },
  { tag: t.attributeValue, color: '#34d399' },
]);

const lightSyntax = HighlightStyle.define([
  { tag: t.keyword, color: '#7c3aed', fontWeight: '600' },
  { tag: [t.propertyName], color: '#0369a1' },
  { tag: [t.function(t.variableName), t.labelName], color: '#1d4ed8' },
  { tag: [t.typeName, t.className, t.number], color: '#b45309' },
  { tag: [t.operator, t.regexp], color: '#0891b2' },
  { tag: [t.meta, t.comment], color: '#64748b', fontStyle: 'italic' },
  { tag: [t.atom, t.bool], color: '#be185d' },
  { tag: [t.string], color: '#047857' },
  { tag: t.tagName, color: '#be123c' },
  { tag: t.attributeName, color: '#1d4ed8' },
  { tag: t.attributeValue, color: '#047857' },
]);

function getLanguageExtension(lang: FileLanguage) {
  switch (lang) {
    case 'html':
      return html({ autoCloseTags: true });
    case 'css':
      return css();
    case 'javascript':
      return javascript({ jsx: true });
    case 'typescript':
      return javascript({ typescript: true, jsx: true });
    case 'json':
      return json();
    case 'markdown':
      return markdown();
    case 'python':
      return python();
    default:
      return [];
  }
}

function getFileTabIcon(file: ProjectFile) {
  const color = getFileAccentColor(file.path);
  if (file.language === 'json') return <FileJson className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
  if (file.language === 'markdown' || file.language === 'text')
    return <FileText className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
  if (file.language === 'css') return <FileType className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
  return <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
}

interface CodeEditorProps {
  files: ProjectFile[];
  openFileIds: string[];
  activeFileId: string | null;
  dirtyFileIds: Set<string>;
  settings: EditorSettings;
  diagnostics: Diagnostic[];
  jumpTarget: { fileId: string; line: number; col: number; nonce: number } | null;
  pendingInsert: { text: string; nonce: number } | null;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onChangeContent: (fileId: string, content: string) => void;
  onCursorChange: (pos: { line: number; col: number }) => void;
  onSaveFile: () => void;
  onFormatFile: () => void;
  onToggleWrap: () => void;
  onCreateFile: () => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  files,
  openFileIds,
  activeFileId,
  dirtyFileIds,
  settings,
  diagnostics,
  jumpTarget,
  pendingInsert,
  onSelectTab,
  onCloseTab,
  onChangeContent,
  onCursorChange,
  onSaveFile,
  onFormatFile,
  onToggleWrap,
  onCreateFile,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const minimapRef = useRef<HTMLDivElement>(null);
  const [scrollFraction, setScrollFraction] = useState(0);

  const onChangeRef = useRef(onChangeContent);
  const onCursorRef = useRef(onCursorChange);
  const onSaveRef = useRef(onSaveFile);
  const onFormatRef = useRef(onFormatFile);
  const activeFileIdRef = useRef(activeFileId);
  const diagnosticsRef = useRef(diagnostics);
  const filesRef = useRef(files);

  onChangeRef.current = onChangeContent;
  onCursorRef.current = onCursorChange;
  onSaveRef.current = onSaveFile;
  onFormatRef.current = onFormatFile;
  activeFileIdRef.current = activeFileId;
  diagnosticsRef.current = diagnostics;
  filesRef.current = files;

  const langCompartment = useMemo(() => new Compartment(), []);
  const themeCompartment = useMemo(() => new Compartment(), []);
  const wrapCompartment = useMemo(() => new Compartment(), []);
  const lineNumCompartment = useMemo(() => new Compartment(), []);
  const tabSizeCompartment = useMemo(() => new Compartment(), []);

  const openFiles = useMemo(
    () => openFileIds.map((id) => files.find((f) => f.id === id)).filter((f): f is ProjectFile => Boolean(f)),
    [openFileIds, files]
  );

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId && !f.isDirectory),
    [files, activeFileId]
  );

  const buildTheme = (dark: boolean) =>
    EditorView.theme(
      {
        '&': {
          color: dark ? '#e6eaf2' : '#111827',
          backgroundColor: 'var(--ff-editor-bg)',
        },
        '.cm-content': {
          caretColor: dark ? '#60a5fa' : '#2563eb',
          padding: '10px 0',
        },
        '.cm-cursor, .cm-dropCursor': {
          borderLeftColor: dark ? '#60a5fa' : '#2563eb',
          borderLeftWidth: '2px',
        },
        '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
          backgroundColor: dark ? 'rgba(59, 130, 246, 0.28)' : 'rgba(37, 99, 235, 0.18)',
        },
        '.cm-activeLine': {
          backgroundColor: dark ? 'rgba(59, 130, 246, 0.06)' : 'rgba(37, 99, 235, 0.045)',
        },
        '.cm-matchingBracket': {
          backgroundColor: dark ? 'rgba(6, 182, 212, 0.22)' : 'rgba(8, 145, 178, 0.18)',
          outline: dark ? '1px solid rgba(34, 211, 238, 0.45)' : '1px solid rgba(8, 145, 178, 0.45)',
        },
      },
      { dark }
    );

  // Mount CodeMirror once
  useEffect(() => {
    if (!hostRef.current) return;
    if (viewRef.current) return;

    const customLint = linter((view) => {
      const currentId = activeFileIdRef.current;
      const file = filesRef.current.find((f) => f.id === currentId);
      if (!file) return [];
      const doc = view.state.doc;
      const out: CMDiagnostic[] = [];
      for (const d of diagnosticsRef.current) {
        if (d.filePath !== file.path) continue;
        const safeLine = Math.max(1, Math.min(d.line, doc.lines));
        const lineInfo = doc.line(safeLine);
        out.push({
          from: lineInfo.from,
          to: lineInfo.to,
          severity: d.severity,
          message: `${d.message}${d.explanation ? `\n${d.explanation}` : ''}`,
        });
      }
      return out;
    });

    const state = EditorState.create({
      doc: activeFile?.content ?? '',
      extensions: [
        lineNumCompartment.of(settings.lineNumbers ? lineNumbers() : []),
        highlightActiveLineGutter(),
        foldGutter(),
        drawSelection(),
        dropCursor(),
        EditorState.allowMultipleSelections.of(true),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        rectangularSelection(),
        crosshairCursor(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        history(),
        lintGutter(),
        customLint,
        tabSizeCompartment.of([
          EditorState.tabSize.of(settings.tabSize),
          indentUnit.of(' '.repeat(settings.tabSize)),
        ]),
        wrapCompartment.of(settings.wordWrap ? EditorView.lineWrapping : []),
        langCompartment.of(activeFile ? getLanguageExtension(activeFile.language) : []),
        themeCompartment.of([
          buildTheme(settings.theme === 'dark'),
          syntaxHighlighting(settings.theme === 'dark' ? darkSyntax : lightSyntax, { fallback: true }),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        ]),
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              onSaveRef.current();
              return true;
            },
          },
          {
            key: 'Shift-Alt-f',
            run: () => {
              onFormatRef.current();
              return true;
            },
          },
          indentWithTab,
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && activeFileIdRef.current) {
            onChangeRef.current(activeFileIdRef.current, update.state.doc.toString());
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            onCursorRef.current({ line: line.number, col: head - line.from + 1 });
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;

    const scroller = view.scrollDOM;
    const onScroll = () => {
      const max = scroller.scrollHeight - scroller.clientHeight;
      setScrollFraction(max > 0 ? scroller.scrollTop / max : 0);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      scroller.removeEventListener('scroll', onScroll);
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync active file content & language into CodeMirror without resetting on user typing
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !activeFile) return;

    const currentDoc = view.state.doc.toString();
    if (currentDoc !== activeFile.content) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: activeFile.content },
      });
    }
    view.dispatch({
      effects: langCompartment.reconfigure(getLanguageExtension(activeFile.language)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile?.id, activeFile?.content, activeFile?.language]);

  // Reconfigure theme / wrap / line numbers / tab size dynamically
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const isDark = settings.theme === 'dark';
    view.dispatch({
      effects: [
        themeCompartment.reconfigure([
          buildTheme(isDark),
          syntaxHighlighting(isDark ? darkSyntax : lightSyntax, { fallback: true }),
          syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        ]),
        wrapCompartment.reconfigure(settings.wordWrap ? EditorView.lineWrapping : []),
        lineNumCompartment.reconfigure(settings.lineNumbers ? lineNumbers() : []),
        tabSizeCompartment.reconfigure([
          EditorState.tabSize.of(settings.tabSize),
          indentUnit.of(' '.repeat(settings.tabSize)),
        ]),
      ],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.theme, settings.wordWrap, settings.lineNumbers, settings.tabSize]);

  // Handle jump to line from Problems or Global Search
  useEffect(() => {
    if (!jumpTarget || !viewRef.current || !activeFile) return;
    if (jumpTarget.fileId !== activeFile.id) return;
    const view = viewRef.current;
    const safeLine = Math.max(1, Math.min(jumpTarget.line, view.state.doc.lines));
    const lineInfo = view.state.doc.line(safeLine);
    const pos = Math.min(lineInfo.from + Math.max(0, jumpTarget.col - 1), lineInfo.to);
    view.dispatch({
      selection: { anchor: pos },
      effects: EditorView.scrollIntoView(pos, { y: 'center' }),
    });
    view.focus();
  }, [jumpTarget, activeFile]);

  // Handle snippet insert from Inspector
  useEffect(() => {
    if (!pendingInsert || !viewRef.current || !activeFile) return;
    const view = viewRef.current;
    const sel = view.state.selection.main;
    view.dispatch({
      changes: { from: sel.from, to: sel.to, insert: pendingInsert.text },
      selection: { anchor: sel.from + pendingInsert.text.length },
    });
    view.focus();
  }, [pendingInsert, activeFile]);

  const breadcrumbs = activeFile ? activeFile.path.split('/') : [];

  // Lightweight live minimap lines
  const minimapLines = useMemo(() => {
    if (!activeFile || !settings.minimap) return [];
    return activeFile.content.split('\n').slice(0, 260);
  }, [activeFile, settings.minimap]);

  const handleMinimapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const view = viewRef.current;
    const el = minimapRef.current;
    if (!view || !el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const maxScroll = view.scrollDOM.scrollHeight - view.scrollDOM.clientHeight;
    view.scrollDOM.scrollTop = ratio * Math.max(0, maxScroll);
  };

  return (
    <div
      className="flex h-full min-h-0 min-w-0 flex-col ff-bg"
      style={
        {
          '--ff-editor-font': `'${settings.fontFamily}', ui-monospace, monospace`,
          '--ff-editor-font-size': `${settings.fontSize}px`,
        } as React.CSSProperties
      }
    >
      {/* Tabs Row */}
      <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border ff-surface-alt overflow-hidden">
        <div className="flex h-full flex-1 items-center overflow-x-auto no-scrollbar min-w-0">
          {openFiles.map((file) => {
            const isActive = file.id === activeFileId;
            const isDirty = dirtyFileIds.has(file.id);
            return (
              <div
                key={file.id}
                onClick={() => onSelectTab(file.id)}
                className={`group flex h-full cursor-pointer items-center gap-2 border-r ff-border-subtle px-3 text-xs transition-colors shrink-0 ${
                  isActive
                    ? 'ff-bg ff-text font-medium border-t-2 border-t-blue-500'
                    : 'ff-text-muted hover:ff-text ff-hover border-t-2 border-t-transparent'
                }`}
              >
                {getFileTabIcon(file)}
                <span className="max-w-[140px] truncate">{file.name}</span>
                {isDirty ? (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-400 shrink-0"
                    title="Unsaved changes"
                    aria-label="Unsaved changes"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(file.id);
                  }}
                  aria-label={`Close ${file.name}`}
                  className="rounded p-0.5 ff-text-subtle opacity-60 hover:opacity-100 hover:ff-hover transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Editor quick toolbar */}
        {activeFile && (
          <div className="flex items-center gap-0.5 px-2 shrink-0 border-l ff-border-subtle">
            <button
              type="button"
              onClick={() => viewRef.current && openSearchPanel(viewRef.current)}
              title="Find & Replace (Ctrl+F)"
              className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleWrap}
              title="Toggle word wrap"
              className={`rounded p-1.5 transition-colors ${
                settings.wordWrap ? 'ff-accent-soft ff-accent-text' : 'ff-text-subtle hover:ff-text ff-hover'
              }`}
            >
              <WrapText className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onFormatFile}
              title="Format document (Shift+Alt+F)"
              className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Breadcrumbs */}
      {activeFile && (
        <div className="flex h-6 shrink-0 items-center gap-1 border-b ff-border-subtle ff-bg px-3 text-[11px] ff-text-subtle overflow-hidden">
          {breadcrumbs.map((seg, i) => (
            <React.Fragment key={`${seg}-${i}`}>
              {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />}
              <span className={i === breadcrumbs.length - 1 ? 'ff-text font-medium truncate' : 'truncate'}>
                {seg}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Editor Surface */}
      <div className="relative flex flex-1 min-h-0 min-w-0 overflow-hidden">
        <div
          ref={hostRef}
          className={`flex-1 min-w-0 h-full overflow-hidden select-text ${activeFile ? 'block' : 'hidden'}`}
        />

        {!activeFile && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <FileCode2 className="h-10 w-10 ff-text-subtle opacity-60" />
            <div>
              <p className="text-sm font-medium ff-text">No file open</p>
              <p className="mt-1 text-xs ff-text-subtle">
                Select a file from the Explorer or create a new one to start editing.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateFile}
              className="mt-1 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              Create New File
            </button>
          </div>
        )}

        {/* Live Minimap */}
        {activeFile && settings.minimap && (
          <div
            ref={minimapRef}
            onClick={handleMinimapClick}
            title="Click to jump"
            className="hidden 2xl:block relative w-[64px] shrink-0 cursor-pointer border-l ff-border-subtle ff-surface overflow-hidden select-none"
          >
            <div className="p-1.5 space-y-[2px]">
              {minimapLines.map((line, i) => {
                const trimmed = line.trim();
                const indent = Math.min(20, (line.length - line.trimStart().length) * 1.4);
                const w = Math.min(58, Math.max(4, trimmed.length * 0.8));
                let bg = 'bg-slate-500/25';
                if (/^(import|export|const|let|var|function|def|class|return)\b/.test(trimmed)) {
                  bg = 'bg-violet-400/50';
                } else if (/^<\/?[a-zA-Z]/.test(trimmed)) {
                  bg = 'bg-pink-400/45';
                } else if (/^(\/\/|\/\*|#|<!--)/.test(trimmed)) {
                  bg = 'bg-slate-500/20';
                } else if (/[{}]/.test(trimmed)) {
                  bg = 'bg-cyan-400/40';
                }
                return (
                  <div
                    key={i}
                    className={`h-[2px] rounded-full ${trimmed ? bg : 'bg-transparent'}`}
                    style={{ marginLeft: `${indent}px`, width: `${w}px` }}
                  />
                );
              })}
            </div>
            <div
              className="pointer-events-none absolute left-0 right-0 h-14 bg-blue-500/15 border-y border-blue-500/35"
              style={{ top: `${scrollFraction * 78}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
