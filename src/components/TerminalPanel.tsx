import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Copy,
  Info,
  Plus,
  Search,
  Terminal as TermIcon,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BottomPanelTab,
  ConsoleEntry,
  Diagnostic,
  Project,
  TerminalLine,
  TerminalTab,
  TestChecklistItem,
} from '../types/ide';
import { createId, formatBytes, getParentPath, normalizePath } from '../utils/id';

interface TerminalPanelProps {
  project: Project;
  activeTab: BottomPanelTab;
  consoleEntries: ConsoleEntry[];
  outputLines: string[];
  diagnostics: Diagnostic[];
  checklist: TestChecklistItem[];
  fontSize: number;
  onTabChange: (tab: BottomPanelTab) => void;
  onClearConsole: () => void;
  onClearOutput: () => void;
  onJumpToDiagnostic: (d: Diagnostic) => void;
  onToggleChecklist: (id: string) => void;
  onAddChecklist: (label: string) => void;
  onRunCommandAction: (action: {
    type: 'createFile' | 'createDir' | 'deleteFile' | 'formatAll' | 'runPreview' | 'exportZip' | 'snapshot';
    path?: string;
    name?: string;
  }) => string;
  onClosePanel: () => void;
}

const SUGGESTIONS = [
  'help',
  'ls',
  'pwd',
  'cat index.html',
  'check',
  'format',
  'run',
  'snapshot',
  'export',
  'grep',
  'touch notes.txt',
  'mkdir docs',
  'date',
  'clear',
];

function createInitialTerminal(name: string, projectName: string): TerminalTab {
  return {
    id: createId('term'),
    name,
    cwd: '',
    status: 'idle',
    history: [],
    lines: [
      {
        id: createId('ln'),
        type: 'info',
        text: `FORGEFLOW Workspace Shell — ${projectName}`,
        timestamp: Date.now(),
      },
      {
        id: createId('ln'),
        type: 'output',
        text: 'Type "help" for available browser commands. Note: node/python binaries require a local runtime.',
        timestamp: Date.now(),
      },
    ],
  };
}

export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  project,
  activeTab,
  consoleEntries,
  outputLines,
  diagnostics,
  checklist,
  fontSize,
  onTabChange,
  onClearConsole,
  onClearOutput,
  onJumpToDiagnostic,
  onToggleChecklist,
  onAddChecklist,
  onRunCommandAction,
  onClosePanel,
}) => {
  const [terminals, setTerminals] = useState<TerminalTab[]>(() => [
    createInitialTerminal('Shell 1', project.name),
  ]);
  const [activeTermId, setActiveTermId] = useState<string>(() => terminals[0]?.id ?? '');
  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [newCheck, setNewCheck] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const currentTerm = useMemo(
    () => terminals.find((t) => t.id === activeTermId) ?? terminals[0],
    [terminals, activeTermId]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentTerm?.lines.length, consoleEntries.length, outputLines.length, activeTab]);

  const appendLines = (termId: string, lines: Omit<TerminalLine, 'id' | 'timestamp'>[], status: TerminalTab['status'] = 'idle') => {
    setTerminals((prev) =>
      prev.map((t) =>
        t.id === termId
          ? {
              ...t,
              status,
              lines: [
                ...t.lines,
                ...lines.map((l) => ({ ...l, id: createId('ln'), timestamp: Date.now() })),
              ],
            }
          : t
      )
    );
  };

  const executeCommand = (raw: string) => {
    if (!currentTerm) return;
    const trimmed = raw.trim();
    if (!trimmed) return;

    setTerminals((prev) =>
      prev.map((t) =>
        t.id === currentTerm.id
          ? { ...t, history: [...t.history, trimmed], status: 'running' }
          : t
      )
    );
    setHistoryIdx(-1);

    const promptLabel = currentTerm.cwd ? `/${currentTerm.cwd}` : '/';
    appendLines(currentTerm.id, [{ type: 'input', text: `${promptLabel} $ ${trimmed}` }], 'running');

    const [cmd, ...args] = trimmed.split(/\s+/);
    const argStr = args.join(' ');
    const resolveTarget = (p: string) =>
      normalizePath(p.startsWith('/') ? p : currentTerm.cwd ? `${currentTerm.cwd}/${p}` : p);

    switch (cmd.toLowerCase()) {
      case 'help':
        appendLines(currentTerm.id, [
          { type: 'info', text: 'Available real workspace commands:' },
          { type: 'output', text: '  ls [dir]         List project files and folders' },
          { type: 'output', text: '  cd <dir|..>      Change working directory' },
          { type: 'output', text: '  pwd              Print working directory' },
          { type: 'output', text: '  cat <file>       Display file contents' },
          { type: 'output', text: '  touch <file>     Create an empty file' },
          { type: 'output', text: '  mkdir <dir>      Create a folder' },
          { type: 'output', text: '  rm <path>        Delete a file or folder' },
          { type: 'output', text: '  grep <text>      Search text across project files' },
          { type: 'output', text: '  check            Show project diagnostic summary' },
          { type: 'output', text: '  format           Format project code files' },
          { type: 'output', text: '  run              Reload live browser preview' },
          { type: 'output', text: '  snapshot [name]  Save a local history checkpoint' },
          { type: 'output', text: '  export           Download project as ZIP archive' },
          { type: 'output', text: '  js <expr>        Evaluate a pure JS expression' },
          { type: 'output', text: '  echo <text>      Print text to terminal' },
          { type: 'output', text: '  date | clear | history' },
          { type: 'warn', text: 'Note: python, node, and npm cannot run inside the browser sandbox.' },
        ]);
        break;

      case 'clear':
        setTerminals((prev) =>
          prev.map((t) => (t.id === currentTerm.id ? { ...t, lines: [], status: 'idle' } : t))
        );
        break;

      case 'pwd':
        appendLines(currentTerm.id, [{ type: 'output', text: currentTerm.cwd ? `/${currentTerm.cwd}` : '/' }]);
        break;

      case 'echo':
        appendLines(currentTerm.id, [{ type: 'output', text: argStr }]);
        break;

      case 'date':
        appendLines(currentTerm.id, [{ type: 'output', text: new Date().toString() }]);
        break;

      case 'history':
        appendLines(
          currentTerm.id,
          currentTerm.history.map((h, i) => ({ type: 'output', text: `  ${i + 1}  ${h}` }))
        );
        break;

      case 'ls': {
        const dir = args[0] ? resolveTarget(args[0]) : currentTerm.cwd;
        const items = project.files
          .filter((f) => getParentPath(f.path) === dir)
          .sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || a.name.localeCompare(b.name));
        if (items.length === 0) {
          appendLines(currentTerm.id, [{ type: 'output', text: '(empty directory)' }]);
        } else {
          appendLines(
            currentTerm.id,
            items.map((f) => ({
              type: 'output',
              text: f.isDirectory
                ? `${f.name}/`
                : `${f.name.padEnd(24)} ${formatBytes(new Blob([f.content]).size)}`,
            }))
          );
        }
        break;
      }

      case 'cd': {
        if (!args[0] || args[0] === '/' || args[0] === '~') {
          setTerminals((prev) => prev.map((t) => (t.id === currentTerm.id ? { ...t, cwd: '', status: 'idle' } : t)));
          break;
        }
        if (args[0] === '..') {
          const next = getParentPath(currentTerm.cwd);
          setTerminals((prev) => prev.map((t) => (t.id === currentTerm.id ? { ...t, cwd: next, status: 'idle' } : t)));
          break;
        }
        const target = resolveTarget(args[0]);
        const exists = project.files.some((f) => f.isDirectory && normalizePath(f.path) === target);
        if (!exists) {
          appendLines(currentTerm.id, [{ type: 'error', text: `cd: directory not found: ${target}` }], 'error');
        } else {
          setTerminals((prev) => prev.map((t) => (t.id === currentTerm.id ? { ...t, cwd: target, status: 'idle' } : t)));
        }
        break;
      }

      case 'cat': {
        if (!args[0]) {
          appendLines(currentTerm.id, [{ type: 'error', text: 'Usage: cat <file>' }], 'error');
          break;
        }
        const target = resolveTarget(args[0]);
        const file = project.files.find((f) => !f.isDirectory && normalizePath(f.path) === target);
        if (!file) {
          appendLines(currentTerm.id, [{ type: 'error', text: `cat: file not found: ${target}` }], 'error');
        } else {
          appendLines(currentTerm.id, [{ type: 'output', text: file.content || '(empty file)' }]);
        }
        break;
      }

      case 'touch': {
        if (!args[0]) {
          appendLines(currentTerm.id, [{ type: 'error', text: 'Usage: touch <filename>' }], 'error');
          break;
        }
        const res = onRunCommandAction({ type: 'createFile', path: resolveTarget(args[0]) });
        appendLines(currentTerm.id, [{ type: 'success', text: res }]);
        break;
      }

      case 'mkdir': {
        if (!args[0]) {
          appendLines(currentTerm.id, [{ type: 'error', text: 'Usage: mkdir <folder>' }], 'error');
          break;
        }
        const res = onRunCommandAction({ type: 'createDir', path: resolveTarget(args[0]) });
        appendLines(currentTerm.id, [{ type: 'success', text: res }]);
        break;
      }

      case 'rm': {
        if (!args[0]) {
          appendLines(currentTerm.id, [{ type: 'error', text: 'Usage: rm <path>' }], 'error');
          break;
        }
        const res = onRunCommandAction({ type: 'deleteFile', path: resolveTarget(args[0]) });
        appendLines(currentTerm.id, [{ type: res.startsWith('Error') ? 'error' : 'success', text: res }], res.startsWith('Error') ? 'error' : 'idle');
        break;
      }

      case 'grep': {
        if (!argStr) {
          appendLines(currentTerm.id, [{ type: 'error', text: 'Usage: grep <search-text>' }], 'error');
          break;
        }
        const q = argStr.toLowerCase();
        const hits: Omit<TerminalLine, 'id' | 'timestamp'>[] = [];
        for (const f of project.files) {
          if (f.isDirectory) continue;
          f.content.split('\n').forEach((ln, idx) => {
            if (ln.toLowerCase().includes(q)) {
              hits.push({ type: 'output', text: `${f.path}:${idx + 1}: ${ln.trim().slice(0, 100)}` });
            }
          });
        }
        appendLines(
          currentTerm.id,
          hits.length > 0 ? hits.slice(0, 40) : [{ type: 'output', text: `No matches found for "${argStr}".` }]
        );
        break;
      }

      case 'check': {
        const errs = diagnostics.filter((d) => d.severity === 'error').length;
        const warns = diagnostics.filter((d) => d.severity === 'warning').length;
        appendLines(currentTerm.id, [
          {
            type: errs > 0 ? 'error' : warns > 0 ? 'warn' : 'success',
            text: `Diagnostics: ${errs} error(s), ${warns} warning(s), ${diagnostics.length} total issue(s).`,
          },
          ...diagnostics.slice(0, 10).map((d) => ({
            type: (d.severity === 'error' ? 'error' : 'warn') as TerminalLine['type'],
            text: `  ${d.filePath}:${d.line}:${d.column} — ${d.message}`,
          })),
        ], errs > 0 ? 'error' : 'idle');
        break;
      }

      case 'format': {
        const res = onRunCommandAction({ type: 'formatAll' });
        appendLines(currentTerm.id, [{ type: 'success', text: res }]);
        break;
      }

      case 'run': {
        const res = onRunCommandAction({ type: 'runPreview' });
        appendLines(currentTerm.id, [{ type: res.includes('requires') ? 'warn' : 'success', text: res }]);
        break;
      }

      case 'snapshot': {
        const res = onRunCommandAction({ type: 'snapshot', name: argStr || undefined });
        appendLines(currentTerm.id, [{ type: 'success', text: res }]);
        break;
      }

      case 'export': {
        const res = onRunCommandAction({ type: 'exportZip' });
        appendLines(currentTerm.id, [{ type: 'success', text: res }]);
        break;
      }

      case 'js': {
        if (!argStr) {
          appendLines(currentTerm.id, [{ type: 'error', text: 'Usage: js <expression>' }], 'error');
          break;
        }
        try {
          // Pure JS evaluation explicitly requested by user inside terminal
          // eslint-disable-next-line no-new-func
          const result = new Function(`"use strict"; return (${argStr});`)();
          appendLines(currentTerm.id, [
            {
              type: 'output',
              text: typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result),
            },
          ]);
        } catch (err) {
          appendLines(
            currentTerm.id,
            [{ type: 'error', text: err instanceof Error ? err.message : 'Evaluation error' }],
            'error'
          );
        }
        break;
      }

      case 'python':
      case 'python3':
      case 'node':
      case 'npm':
      case 'npx':
      case 'pip':
      case 'git':
        appendLines(
          currentTerm.id,
          [
            {
              type: 'warn',
              text: `"${cmd}" is not available in the browser sandbox. FORGEFLOW never fakes external runtime execution.`,
            },
            {
              type: 'info',
              text: 'Use "export" to download this project ZIP and run it with your local toolchain, or use "check" for static validation.',
            },
          ],
          'error'
        );
        break;

      default:
        appendLines(
          currentTerm.id,
          [{ type: 'error', text: `Command not found: ${cmd}. Type "help" for supported commands.` }],
          'error'
        );
    }
  };

  const filteredSuggestions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    return SUGGESTIONS.filter((s) => s.startsWith(q) && s !== q).slice(0, 5);
  }, [input]);

  const handleCopyActive = () => {
    let text = '';
    if (activeTab === 'terminal' && currentTerm) {
      text = currentTerm.lines.map((l) => l.text).join('\n');
    } else if (activeTab === 'console') {
      text = consoleEntries.map((c) => `[${c.level}] ${c.message}`).join('\n');
    } else if (activeTab === 'output') {
      text = outputLines.join('\n');
    } else if (activeTab === 'problems') {
      text = diagnostics.map((d) => `${d.filePath}:${d.line}:${d.column} [${d.severity}] ${d.message}`).join('\n');
    }
    navigator.clipboard?.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 1400);
  };

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;
  const q = searchQuery.trim().toLowerCase();

  return (
    <div className="flex h-full min-h-0 flex-col border-t ff-border ff-surface">
      {/* Panel Header */}
      <div className="flex h-8 shrink-0 items-center justify-between border-b ff-border-subtle px-2.5 gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'terminal', label: 'Terminal' },
              { id: 'console', label: `Console${consoleEntries.length ? ` (${consoleEntries.length})` : ''}` },
              {
                id: 'problems',
                label: `Problems${errorCount + warningCount ? ` (${errorCount + warningCount})` : ''}`,
              },
              { id: 'output', label: 'Output' },
              {
                id: 'tests',
                label: `Checklist (${checklist.filter((c) => c.passed).length}/${checklist.length})`,
              },
            ] as Array<{ id: BottomPanelTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'ff-accent-soft ff-accent-text'
                  : 'ff-text-subtle hover:ff-text ff-hover'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {showSearch && (
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter output..."
              autoFocus
              className="w-36 rounded border ff-border ff-bg px-2 py-0.5 text-[11px] ff-text"
            />
          )}
          <button
            type="button"
            onClick={() => setShowSearch((v) => !v)}
            title="Search output"
            className={`rounded p-1 ff-hover transition-colors ${showSearch ? 'ff-accent-text' : 'ff-text-subtle hover:ff-text'}`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyActive}
            title={copiedNotice ? 'Copied' : 'Copy output'}
            className="rounded p-1 ff-text-subtle hover:ff-text ff-hover transition-colors text-[10px]"
          >
            {copiedNotice ? 'Copied' : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'terminal' && currentTerm) {
                setTerminals((prev) =>
                  prev.map((t) => (t.id === currentTerm.id ? { ...t, lines: [], status: 'idle' } : t))
                );
              } else if (activeTab === 'console') onClearConsole();
              else if (activeTab === 'output') onClearOutput();
            }}
            title="Clear"
            className="rounded p-1 ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClosePanel}
            title="Close bottom panel"
            className="rounded p-1 ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {activeTab === 'terminal' && currentTerm && (
          <div className="flex flex-1 min-w-0">
            <div className="flex flex-1 flex-col min-w-0 ff-bg">
              <div
                className="flex-1 overflow-y-auto px-3 py-2 ff-mono leading-relaxed select-text"
                style={{ fontSize: `${fontSize}px` }}
              >
                {currentTerm.lines
                  .filter((l) => !q || l.text.toLowerCase().includes(q))
                  .map((ln) => (
                    <pre
                      key={ln.id}
                      className={`m-0 whitespace-pre-wrap break-words ${
                        ln.type === 'input'
                          ? 'text-cyan-500 dark:text-cyan-400 font-medium'
                          : ln.type === 'error'
                          ? 'text-red-500 dark:text-red-400'
                          : ln.type === 'warn'
                          ? 'text-amber-600 dark:text-amber-400'
                          : ln.type === 'success'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : ln.type === 'info'
                          ? 'text-blue-500 dark:text-blue-400'
                          : 'ff-text-muted'
                      }`}
                    >
                      {ln.text}
                    </pre>
                  ))}
                <div ref={endRef} />
              </div>

              {filteredSuggestions.length > 0 && (
                <div className="flex items-center gap-1.5 border-t ff-border-subtle px-3 py-1 ff-surface-alt">
                  <span className="text-[10px] ff-text-subtle">Suggestions:</span>
                  {filteredSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setInput(s)}
                      className="rounded px-1.5 py-0.5 text-[10px] ff-mono ff-accent-soft ff-accent-text hover:opacity-80"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeCommand(input);
                  setInput('');
                }}
                className="flex items-center gap-2 border-t ff-border-subtle px-3 py-1.5 ff-surface"
              >
                <span className="ff-mono text-xs text-cyan-500 shrink-0">
                  {currentTerm.cwd ? `/${currentTerm.cwd}` : '/'} $
                </span>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp' && currentTerm.history.length > 0) {
                      e.preventDefault();
                      const next = historyIdx < currentTerm.history.length - 1 ? historyIdx + 1 : historyIdx;
                      setHistoryIdx(next);
                      setInput(currentTerm.history[currentTerm.history.length - 1 - next] ?? '');
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      if (historyIdx <= 0) {
                        setHistoryIdx(-1);
                        setInput('');
                      } else {
                        const next = historyIdx - 1;
                        setHistoryIdx(next);
                        setInput(currentTerm.history[currentTerm.history.length - 1 - next] ?? '');
                      }
                    } else if (e.key === 'Tab' && filteredSuggestions.length > 0) {
                      e.preventDefault();
                      setInput(filteredSuggestions[0]);
                    }
                  }}
                  placeholder='Type a command (try "help", "ls", "check")'
                  className="flex-1 bg-transparent ff-mono text-xs ff-text placeholder:ff-text-subtle focus:outline-none"
                />
                <span className="text-[10px] ff-text-subtle ff-mono">
                  {currentTerm.status}
                </span>
              </form>
            </div>

            {/* Multiple Terminal Tabs sidebar */}
            <div className="w-32 shrink-0 border-l ff-border-subtle ff-surface p-1.5 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  const t = createInitialTerminal(`Shell ${terminals.length + 1}`, project.name);
                  setTerminals((prev) => [...prev, t]);
                  setActiveTermId(t.id);
                }}
                className="flex items-center gap-1 rounded px-2 py-1 text-[11px] ff-text-muted ff-hover transition-colors"
              >
                <Plus className="h-3 w-3" /> New Shell
              </button>
              <div className="flex-1 overflow-y-auto space-y-0.5">
                {terminals.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setActiveTermId(t.id)}
                    className={`flex items-center justify-between gap-1 rounded px-2 py-1 text-[11px] cursor-pointer ${
                      t.id === currentTerm.id ? 'ff-accent-soft ff-text font-medium' : 'ff-text-subtle ff-hover'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <TermIcon className="h-3 w-3 shrink-0" />
                      {t.name}
                    </span>
                    {terminals.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = terminals.filter((x) => x.id !== t.id);
                          setTerminals(next);
                          if (activeTermId === t.id) setActiveTermId(next[0].id);
                        }}
                        className="opacity-60 hover:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'console' && (
          <div className="flex-1 overflow-y-auto p-2.5 ff-bg ff-mono text-xs select-text space-y-1">
            {consoleEntries.length === 0 ? (
              <p className="py-6 text-center text-xs ff-text-subtle font-sans">
                Preview console logs will appear here when your project executes.
              </p>
            ) : (
              consoleEntries
                .filter((c) => !q || c.message.toLowerCase().includes(q))
                .map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-start gap-2 rounded px-2 py-1 ${
                      c.level === 'error'
                        ? 'bg-red-500/10 text-red-500 dark:text-red-300'
                        : c.level === 'warn'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300'
                        : c.level === 'system'
                        ? 'text-blue-500 dark:text-blue-400'
                        : 'ff-text-muted'
                    }`}
                  >
                    <span className="text-[10px] opacity-60 shrink-0">
                      {new Date(c.timestamp).toLocaleTimeString()}
                    </span>
                    <span className="break-words">{c.message}</span>
                  </div>
                ))
            )}
            <div ref={endRef} />
          </div>
        )}

        {activeTab === 'problems' && (
          <div className="flex-1 overflow-y-auto ff-bg divide-y ff-border-subtle">
            {diagnostics.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-xs ff-text-subtle">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <span>No problems detected in workspace files.</span>
              </div>
            ) : (
              diagnostics
                .filter((d) => !q || d.message.toLowerCase().includes(q) || d.filePath.toLowerCase().includes(q))
                .map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onJumpToDiagnostic(d)}
                    className="flex w-full items-start gap-2.5 px-3 py-2 text-left ff-hover transition-colors"
                  >
                    {d.severity === 'error' ? (
                      <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    ) : d.severity === 'warning' ? (
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium ff-text truncate">{d.message}</span>
                        <span className="ff-mono text-[11px] ff-text-subtle shrink-0">
                          {d.filePath}:{d.line}:{d.column}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] ff-text-muted leading-snug">{d.explanation}</p>
                      {d.suggestion && (
                        <p className="mt-0.5 text-[11px] text-cyan-600 dark:text-cyan-400">
                          Fix: {d.suggestion}
                        </p>
                      )}
                    </div>
                  </button>
                ))
            )}
          </div>
        )}

        {activeTab === 'output' && (
          <div className="flex-1 overflow-y-auto p-3 ff-bg ff-mono text-xs ff-text-muted space-y-1 select-text">
            {outputLines.length === 0 ? (
              <p className="py-6 text-center font-sans ff-text-subtle">No activity output yet.</p>
            ) : (
              outputLines
                .filter((l) => !q || l.toLowerCase().includes(q))
                .map((line, i) => (
                  <div key={i} className="whitespace-pre-wrap">{line}</div>
                ))
            )}
            <div ref={endRef} />
          </div>
        )}

        {activeTab === 'tests' && (
          <div className="flex flex-1 flex-col min-h-0 ff-bg p-3 gap-2 overflow-y-auto">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCheck.trim()) return;
                onAddChecklist(newCheck.trim());
                setNewCheck('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newCheck}
                onChange={(e) => setNewCheck(e.target.value)}
                placeholder="Add a manual verification item..."
                className="flex-1 rounded-md border ff-border ff-surface px-2.5 py-1 text-xs ff-text"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-500"
              >
                Add
              </button>
            </form>
            <div className="space-y-1">
              {checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleChecklist(item.id)}
                  className="flex w-full items-start gap-2 rounded-md px-2.5 py-1.5 text-left text-xs ff-hover transition-colors"
                >
                  {item.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 ff-text-subtle shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <span className={item.passed ? 'ff-text-subtle line-through' : 'ff-text'}>
                      {item.label}
                    </span>
                    {item.detail && (
                      <p className="text-[11px] ff-text-subtle">{item.detail}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
