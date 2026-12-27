import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Copy,
  FileCode2,
  ListTree,
  Palette,
  Plus,
} from 'lucide-react';
import type { Diagnostic, ProjectFile } from '../types/ide';
import { SNIPPET_LIBRARY } from '../utils/extensions';
import { getLanguageLabel } from '../utils/fileIcons';
import { formatBytes, formatDate } from '../utils/id';

interface RightInspectorProps {
  activeFile: ProjectFile | undefined;
  allFiles: ProjectFile[];
  diagnostics: Diagnostic[];
  showOutline: boolean;
  showSnippets: boolean;
  showColorHints: boolean;
  onJumpToLine: (fileId: string, line: number, col: number) => void;
  onInsertSnippet: (code: string) => void;
  onNotify: (msg: string) => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  activeFile,
  allFiles,
  diagnostics,
  showOutline,
  showSnippets,
  showColorHints,
  onJumpToLine,
  onInsertSnippet,
  onNotify,
}) => {
  const [tab, setTab] = useState<'inspect' | 'snippets'>('inspect');

  const outline = useMemo(() => {
    if (!activeFile || !showOutline) return [];
    const lines = activeFile.content.split('\n');
    const items: Array<{ label: string; line: number; kind: string }> = [];

    lines.forEach((raw, idx) => {
      const line = raw.trim();
      if (activeFile.language === 'markdown') {
        const m = line.match(/^(#{1,4})\s+(.+)/);
        if (m) items.push({ label: m[2], line: idx + 1, kind: `H${m[1].length}` });
      } else if (activeFile.language === 'javascript' || activeFile.language === 'typescript') {
        const fn = line.match(/(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][\w$]*)/);
        const cls = line.match(/(?:export\s+)?class\s+([a-zA-Z_$][\w$]*)/);
        if (fn) items.push({ label: `${fn[1]}()`, line: idx + 1, kind: 'fn' });
        else if (cls) items.push({ label: cls[1], line: idx + 1, kind: 'class' });
      } else if (activeFile.language === 'css') {
        const sel = line.match(/^([.#a-zA-Z:[\]-][^\{,]+)\s*\{/);
        if (sel) items.push({ label: sel[1].trim(), line: idx + 1, kind: 'css' });
      } else if (activeFile.language === 'html') {
        const heading = line.match(/<(section|header|main|footer|h1|h2)\b[^>]*id=["']([^"']+)["']/i);
        if (heading) items.push({ label: `#${heading[2]}`, line: idx + 1, kind: heading[1].toLowerCase() });
      } else if (activeFile.language === 'python') {
        const py = line.match(/^(def|class)\s+([a-zA-Z_][\w]*)/);
        if (py) items.push({ label: py[2], line: idx + 1, kind: py[1] });
      }
    });
    return items.slice(0, 30);
  }, [activeFile, showOutline]);

  const colors = useMemo(() => {
    if (!showColorHints) return [];
    const set = new Set<string>();
    const targets = activeFile?.language === 'css'
      ? [activeFile]
      : allFiles.filter((f) => f.language === 'css');
    for (const file of targets) {
      const found = file.content.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? [];
      for (const c of found) set.add(c.toLowerCase());
    }
    return Array.from(set).slice(0, 24);
  }, [activeFile, allFiles, showColorHints]);

  const fileDiagnostics = useMemo(
    () => (activeFile ? diagnostics.filter((d) => d.filePath === activeFile.path) : []),
    [activeFile, diagnostics]
  );

  return (
    <div className="flex h-full min-h-0 flex-col ff-surface">
      <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border-subtle px-2.5 gap-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('inspect')}
            className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
              tab === 'inspect' ? 'ff-accent-soft ff-accent-text' : 'ff-text-subtle hover:ff-text'
            }`}
          >
            Inspector
          </button>
          {showSnippets && (
            <button
              type="button"
              onClick={() => setTab('snippets')}
              className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                tab === 'snippets' ? 'ff-accent-soft ff-accent-text' : 'ff-text-subtle hover:ff-text'
              }`}
            >
              Snippets
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5 text-xs">
        {tab === 'inspect' && (
          <>
            {/* File Properties */}
            <section>
              <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold ff-text-muted">
                <FileCode2 className="h-3.5 w-3.5" /> File Properties
              </h3>
              {activeFile ? (
                <dl className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="ff-text-subtle">Name</dt>
                    <dd className="ff-text font-medium truncate">{activeFile.name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="ff-text-subtle">Language</dt>
                    <dd className="ff-text">{getLanguageLabel(activeFile.language)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="ff-text-subtle">Size</dt>
                    <dd className="ff-mono ff-text">{formatBytes(new Blob([activeFile.content]).size)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="ff-text-subtle">Lines</dt>
                    <dd className="ff-mono ff-text">{activeFile.content.split('\n').length}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="ff-text-subtle">Modified</dt>
                    <dd className="ff-text">{formatDate(activeFile.updatedAt)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="text-[11px] ff-text-subtle">Open a file to inspect its details.</p>
              )}
            </section>

            {/* File Diagnostics */}
            {activeFile && fileDiagnostics.length > 0 && (
              <section className="border-t ff-border-subtle pt-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold ff-text-muted">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" /> File Diagnostics ({fileDiagnostics.length})
                </h3>
                <div className="space-y-1.5">
                  {fileDiagnostics.slice(0, 6).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onJumpToLine(activeFile.id, d.line, d.column)}
                      className="block w-full rounded-md border ff-border-subtle ff-bg p-2 text-left ff-hover transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={d.severity === 'error' ? 'text-red-500 font-medium' : 'text-amber-500 font-medium'}>
                          Line {d.line}
                        </span>
                        <span className="ff-text-subtle">{d.source}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] ff-text">{d.message}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Outline */}
            {showOutline && activeFile && (
              <section className="border-t ff-border-subtle pt-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold ff-text-muted">
                  <ListTree className="h-3.5 w-3.5" /> Outline
                </h3>
                {outline.length === 0 ? (
                  <p className="text-[11px] ff-text-subtle">No symbols detected in this file.</p>
                ) : (
                  <div className="space-y-0.5">
                    {outline.map((item, i) => (
                      <button
                        key={`${item.label}-${i}`}
                        type="button"
                        onClick={() => onJumpToLine(activeFile.id, item.line, 1)}
                        className="flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-[11px] ff-text-muted ff-hover transition-colors"
                      >
                        <span className="truncate ff-mono">{item.label}</span>
                        <span className="ff-mono text-[10px] ff-text-subtle shrink-0">
                          {item.kind} · {item.line}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* CSS Color Hints extension */}
            {showColorHints && colors.length > 0 && (
              <section className="border-t ff-border-subtle pt-4">
                <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold ff-text-muted">
                  <Palette className="h-3.5 w-3.5" /> CSS Palette
                </h3>
                <div className="grid grid-cols-4 gap-1.5">
                  {colors.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(hex);
                        onNotify(`Copied ${hex}`);
                      }}
                      title={`Copy ${hex}`}
                      className="flex flex-col items-center gap-1 rounded border ff-border-subtle p-1 ff-hover"
                    >
                      <span
                        className="h-5 w-full rounded-sm border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="ff-mono text-[9px] ff-text-subtle">{hex}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {tab === 'snippets' && showSnippets && (
          <div className="space-y-2.5">
            <p className="text-[11px] ff-text-subtle">
              Insert boilerplate snippets directly at your editor cursor.
            </p>
            {SNIPPET_LIBRARY.map((s) => (
              <div key={s.id} className="rounded-lg border ff-border-subtle ff-bg p-2.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium ff-text">{s.title}</span>
                  <span className="text-[10px] ff-text-subtle">{s.language}</span>
                </div>
                <pre className="ff-mono text-[10px] ff-text-muted overflow-x-auto max-h-20 rounded ff-surface-alt p-1.5">
                  {s.code}
                </pre>
                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!activeFile}
                    onClick={() => onInsertSnippet(s.code)}
                    className="flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-blue-500 disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" /> Insert
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(s.code);
                      onNotify(`Copied snippet "${s.title}"`);
                    }}
                    className="flex items-center gap-1 rounded border ff-border px-2 py-1 text-[10px] ff-text-muted ff-hover"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
