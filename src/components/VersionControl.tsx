import React, { useMemo, useState } from 'react';
import { diffLines } from 'diff';
import { Bookmark, GitBranch, History, RotateCcw, Trash2 } from 'lucide-react';
import type { Project, ProjectSnapshot } from '../types/ide';
import { formatRelativeTime } from '../utils/id';

interface VersionControlProps {
  project: Project;
  snapshots: ProjectSnapshot[];
  onCreateSnapshot: (name: string, note: string, isCheckpoint: boolean) => void;
  onRestoreSnapshot: (snapshot: ProjectSnapshot) => void;
  onRestoreSingleFile: (snapshot: ProjectSnapshot, filePath: string) => void;
  onDeleteSnapshot: (id: string) => void;
}

export const VersionControl: React.FC<VersionControlProps> = ({
  project,
  snapshots,
  onCreateSnapshot,
  onRestoreSnapshot,
  onRestoreSingleFile,
  onDeleteSnapshot,
}) => {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [selectedSnapId, setSelectedSnapId] = useState<string | null>(null);
  const [diffPath, setDiffPath] = useState<string | null>(null);

  const projectSnapshots = useMemo(
    () =>
      snapshots
        .filter((s) => s.projectId === project.id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [snapshots, project.id]
  );

  const latestSnap = projectSnapshots[0] ?? null;

  // Compute live unsaved/modified files since the latest snapshot
  const changedSinceLatest = useMemo(() => {
    const out: Array<{ path: string; status: 'modified' | 'added' | 'deleted' }> = [];
    const currentFiles = project.files.filter((f) => !f.isDirectory);
    if (!latestSnap) {
      return currentFiles.map((f) => ({ path: f.path, status: 'added' as const }));
    }
    const prevMap = new Map(latestSnap.files.map((f) => [f.path, f.content]));
    const currMap = new Map(currentFiles.map((f) => [f.path, f.content]));

    for (const [p, c] of currMap) {
      if (!prevMap.has(p)) out.push({ path: p, status: 'added' });
      else if (prevMap.get(p) !== c) out.push({ path: p, status: 'modified' });
    }
    for (const [p] of prevMap) {
      if (!currMap.has(p)) out.push({ path: p, status: 'deleted' });
    }
    return out;
  }, [project.files, latestSnap]);

  const activeSnap =
    projectSnapshots.find((s) => s.id === selectedSnapId) ?? latestSnap;

  const diffResult = useMemo(() => {
    if (!activeSnap || !diffPath) return [];
    const oldContent = activeSnap.files.find((f) => f.path === diffPath)?.content ?? '';
    const newContent = project.files.find((f) => !f.isDirectory && f.path === diffPath)?.content ?? '';
    return diffLines(oldContent, newContent);
  }, [activeSnap, diffPath, project.files]);

  return (
    <div className="flex h-full min-h-0 flex-col ff-surface">
      <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border-subtle px-3">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold ff-text-muted">
          <History className="h-3.5 w-3.5" /> Local History
        </span>
        <span className="text-[10px] ff-text-subtle">{projectSnapshots.length} saved</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-4 text-xs">
        <p className="rounded-md border ff-border-subtle ff-bg px-2.5 py-2 text-[11px] ff-text-subtle leading-relaxed">
          <GitBranch className="inline h-3 w-3 mr-1 -mt-0.5 text-cyan-500" />
          Git CLI is unavailable inside the browser sandbox. FORGEFLOW provides local snapshots, named checkpoints, line diffs, and instant restore.
        </p>

        {/* Save Checkpoint Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const label = name.trim() || `Checkpoint ${projectSnapshots.length + 1}`;
            onCreateSnapshot(label, note.trim(), true);
            setName('');
            setNote('');
          }}
          className="space-y-2 border-b ff-border-subtle pb-3"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Checkpoint name..."
            className="w-full rounded-md border ff-border ff-bg px-2.5 py-1.5 text-xs ff-text"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional description..."
            className="w-full rounded-md border ff-border ff-bg px-2.5 py-1.5 text-xs ff-text"
          />
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            <Bookmark className="h-3.5 w-3.5" /> Save Checkpoint
          </button>
        </form>

        {/* Changed files since last snapshot */}
        <section>
          <h3 className="mb-1.5 text-[11px] font-semibold ff-text-muted">
            Changed since last snapshot ({changedSinceLatest.length})
          </h3>
          {changedSinceLatest.length === 0 ? (
            <p className="text-[11px] ff-text-subtle">Workspace matches latest snapshot.</p>
          ) : (
            <div className="space-y-1">
              {changedSinceLatest.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => setDiffPath(item.path === diffPath ? null : item.path)}
                  className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-[11px] ff-hover ${
                    diffPath === item.path ? 'ff-accent-soft ff-text font-medium' : 'ff-text-muted'
                  }`}
                >
                  <span className="truncate ff-mono">{item.path}</span>
                  <span
                    className={`shrink-0 ff-mono text-[10px] ${
                      item.status === 'added'
                        ? 'text-emerald-500'
                        : item.status === 'deleted'
                        ? 'text-red-500'
                        : 'text-amber-500'
                    }`}
                  >
                    {item.status === 'added' ? 'A' : item.status === 'deleted' ? 'D' : 'M'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Diff viewer */}
        {diffPath && activeSnap && (
          <section className="rounded-lg border ff-border ff-bg overflow-hidden">
            <div className="flex items-center justify-between border-b ff-border-subtle px-2.5 py-1.5 text-[10px]">
              <span className="ff-mono ff-text truncate">{diffPath}</span>
              <button
                type="button"
                onClick={() => onRestoreSingleFile(activeSnap, diffPath)}
                className="ff-accent-text hover:underline shrink-0"
              >
                Restore file
              </button>
            </div>
            <div className="max-h-48 overflow-auto p-1.5 ff-mono text-[10px] leading-relaxed select-text">
              {diffResult.map((part, i) => (
                <pre
                  key={i}
                  className={`m-0 whitespace-pre-wrap px-1 ${
                    part.added
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : part.removed
                      ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                      : 'ff-text-subtle'
                  }`}
                >
                  {part.value}
                </pre>
              ))}
            </div>
          </section>
        )}

        {/* Snapshot timeline */}
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-semibold ff-text-muted">History Timeline</h3>
          {projectSnapshots.length === 0 ? (
            <p className="text-[11px] ff-text-subtle">
              Save your first checkpoint to track edits and compare versions.
            </p>
          ) : (
            projectSnapshots.map((snap) => {
              const isSel = activeSnap?.id === snap.id;
              return (
                <div
                  key={snap.id}
                  onClick={() => {
                    setSelectedSnapId(snap.id);
                    if (snap.changedPaths[0]) setDiffPath(snap.changedPaths[0]);
                  }}
                  className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${
                    isSel ? 'border-blue-500/60 ff-accent-soft' : 'ff-border-subtle ff-bg ff-hover'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium ff-text truncate">{snap.name}</div>
                      <div className="text-[10px] ff-text-subtle mt-0.5">
                        {formatRelativeTime(snap.createdAt)} · {snap.files.length} files
                      </div>
                      {snap.note && <p className="text-[11px] ff-text-muted mt-1">{snap.note}</p>}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRestoreSnapshot(snap);
                        }}
                        title="Restore this checkpoint"
                        className="rounded p-1 ff-text-subtle hover:text-blue-400 ff-hover"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSnapshot(snap.id);
                        }}
                        title="Delete snapshot"
                        className="rounded p-1 ff-text-subtle hover:text-red-400 ff-hover"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
};
