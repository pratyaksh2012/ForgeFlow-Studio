import React, { useMemo, useState } from 'react';
import { Replace, Search } from 'lucide-react';
import type { ProjectFile } from '../types/ide';

interface GlobalSearchPanelProps {
  files: ProjectFile[];
  onJumpToMatch: (fileId: string, line: number, col: number) => void;
  onReplaceAll: (searchText: string, replaceText: string, caseSensitive: boolean) => number;
}

export const GlobalSearchPanel: React.FC<GlobalSearchPanelProps> = ({
  files,
  onJumpToMatch,
  onReplaceAll,
}) => {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [replacedMsg, setReplacedMsg] = useState<string | null>(null);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    const needle = caseSensitive ? query : query.toLowerCase();
    const out: Array<{
      fileId: string;
      filePath: string;
      line: number;
      col: number;
      preview: string;
    }> = [];

    for (const file of files) {
      if (file.isDirectory) continue;
      const lines = file.content.split('\n');
      lines.forEach((lineText, idx) => {
        const hay = caseSensitive ? lineText : lineText.toLowerCase();
        const pos = hay.indexOf(needle);
        if (pos !== -1) {
          out.push({
            fileId: file.id,
            filePath: file.path,
            line: idx + 1,
            col: pos + 1,
            preview: lineText.trim().slice(0, 90),
          });
        }
      });
    }
    return out.slice(0, 150);
  }, [files, query, caseSensitive]);

  return (
    <div className="flex h-full min-h-0 flex-col ff-surface">
      <div className="flex h-9 shrink-0 items-center border-b ff-border-subtle px-3">
        <span className="text-[11px] font-semibold ff-text-muted">Search Project</span>
      </div>

      <div className="p-2.5 space-y-2 border-b ff-border-subtle">
        <div className="flex items-center gap-1.5 rounded-md border ff-border ff-bg px-2 py-1.5">
          <Search className="h-3.5 w-3.5 ff-text-subtle shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setReplacedMsg(null);
            }}
            placeholder="Find across files..."
            className="w-full bg-transparent text-xs ff-text placeholder:ff-text-subtle focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCaseSensitive((v) => !v)}
            title="Match case"
            className={`rounded px-1 text-[10px] font-mono ${
              caseSensitive ? 'ff-accent-soft ff-accent-text font-semibold' : 'ff-text-subtle hover:ff-text'
            }`}
          >
            Aa
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex flex-1 items-center gap-1.5 rounded-md border ff-border ff-bg px-2 py-1.5">
            <Replace className="h-3.5 w-3.5 ff-text-subtle shrink-0" />
            <input
              type="text"
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              placeholder="Replace with..."
              className="w-full bg-transparent text-xs ff-text placeholder:ff-text-subtle focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={!query.trim() || matches.length === 0}
            onClick={() => {
              const count = onReplaceAll(query, replacement, caseSensitive);
              setReplacedMsg(`Replaced ${count} occurrence(s).`);
            }}
            className="rounded-md border ff-border px-2.5 py-1.5 text-[11px] font-medium ff-text ff-hover disabled:opacity-40 whitespace-nowrap"
          >
            All
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] ff-text-subtle">
          <span>{query.trim() ? `${matches.length} result(s)` : 'Type to search project'}</span>
          {replacedMsg && <span className="text-emerald-500">{replacedMsg}</span>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y ff-border-subtle">
        {matches.map((m, i) => (
          <button
            key={`${m.fileId}-${m.line}-${i}`}
            type="button"
            onClick={() => onJumpToMatch(m.fileId, m.line, m.col)}
            className="block w-full px-3 py-2 text-left ff-hover transition-colors"
          >
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium ff-text truncate">{m.filePath}</span>
              <span className="ff-mono ff-text-subtle shrink-0">:{m.line}</span>
            </div>
            <p className="mt-0.5 truncate ff-mono text-[11px] ff-text-muted">{m.preview}</p>
          </button>
        ))}
      </div>
    </div>
  );
};
