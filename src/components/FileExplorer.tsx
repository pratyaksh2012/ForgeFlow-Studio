import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Info,
  Pencil,
  Scissors,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ProjectFile } from '../types/ide';
import { getFileAccentColor } from '../utils/fileIcons';
import { formatBytes, getParentPath, joinPath, normalizePath } from '../utils/id';

interface FileExplorerProps {
  projectName: string;
  files: ProjectFile[];
  activeFileId: string | null;
  dirtyFileIds: Set<string>;
  onSelectFile: (id: string) => void;
  onCreateFile: (parentDir: string) => void;
  onCreateFolder: (parentDir: string) => void;
  onRenameItem: (file: ProjectFile) => void;
  onDeleteItems: (files: ProjectFile[]) => void;
  onDuplicateFile: (file: ProjectFile) => void;
  onMoveItem: (sourcePath: string, targetDir: string) => void;
  onCopyPath: (path: string) => void;
  onImportFiles: (fileList: FileList) => void;
  onExportFile: (file: ProjectFile) => void;
  onShowProperties: (file: ProjectFile) => void;
  onPasteItem: (sourceId: string, targetDir: string, mode: 'copy' | 'cut') => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  projectName,
  files,
  activeFileId,
  dirtyFileIds,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onRenameItem,
  onDeleteItems,
  onDuplicateFile,
  onMoveItem,
  onCopyPath,
  onImportFiles,
  onExportFile,
  onShowProperties,
  onPasteItem,
}) => {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(['src', 'styles', 'data']));
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [clipboard, setClipboard] = useState<{ id: string; mode: 'copy' | 'cut' } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; file: ProjectFile | null } | null>(null);
  const [dragOverDir, setDragOverDir] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleDir = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const sortedFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? files.filter((f) => !f.isDirectory && f.path.toLowerCase().includes(q))
      : files;
    return [...list].sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [files, query]);

  const childrenOf = (dirPath: string) =>
    sortedFiles.filter((f) => getParentPath(f.path) === normalizePath(dirPath));

  const renderFileIcon = (file: ProjectFile, isOpen: boolean) => {
    if (file.isDirectory) {
      return isOpen ? (
        <FolderOpen className="h-3.5 w-3.5 shrink-0 text-blue-400" />
      ) : (
        <Folder className="h-3.5 w-3.5 shrink-0 text-blue-400/80" />
      );
    }
    const color = getFileAccentColor(file.path);
    if (file.language === 'json') return <FileJson className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
    if (file.language === 'markdown' || file.language === 'text')
      return <FileText className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
    return <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${color}`} />;
  };

  const handleRowClick = (e: React.MouseEvent, file: ProjectFile) => {
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(file.id)) next.delete(file.id);
        else next.add(file.id);
        return next;
      });
      return;
    }
    setSelectedIds(new Set([file.id]));
    if (file.isDirectory) {
      toggleDir(file.path);
    } else {
      onSelectFile(file.id);
    }
  };

  const handleDropOnDir = (e: React.DragEvent, targetDir: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverDir(null);
    const sourcePath = e.dataTransfer.getData('text/forgeflow-path');
    if (sourcePath && sourcePath !== targetDir && !targetDir.startsWith(`${sourcePath}/`)) {
      onMoveItem(sourcePath, targetDir);
      if (targetDir) setExpanded((prev) => new Set(prev).add(targetDir));
    }
  };

  const renderTree = (parentDir: string, depth: number): React.ReactNode => {
    const nodes = childrenOf(parentDir);
    return nodes.map((node) => {
      const isOpen = expanded.has(node.path);
      const isSelected = selectedIds.has(node.id) || node.id === activeFileId;
      const isDirty = dirtyFileIds.has(node.id);
      const isDropTarget = dragOverDir === node.path && node.isDirectory;

      return (
        <div key={node.id}>
          <div
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('text/forgeflow-path', node.path);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              if (!node.isDirectory) return;
              e.preventDefault();
              setDragOverDir(node.path);
            }}
            onDragLeave={() => {
              if (dragOverDir === node.path) setDragOverDir(null);
            }}
            onDrop={(e) => {
              if (node.isDirectory) handleDropOnDir(e, node.path);
            }}
            onClick={(e) => handleRowClick(e, node)}
            onContextMenu={(e) => {
              e.preventDefault();
              setSelectedIds((prev) => (prev.has(node.id) ? prev : new Set([node.id])));
              setContextMenu({ x: e.clientX, y: e.clientY, file: node });
            }}
            style={{ paddingLeft: `${8 + depth * 12}px` }}
            className={`group flex h-7 cursor-pointer items-center justify-between gap-1 pr-2 text-xs transition-colors ${
              isDropTarget
                ? 'bg-blue-500/20 text-blue-300'
                : isSelected
                ? 'ff-accent-soft ff-text font-medium'
                : 'ff-text-muted hover:ff-text ff-hover'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {node.isDirectory ? (
                isOpen ? (
                  <ChevronDown className="h-3 w-3 shrink-0 ff-text-subtle" />
                ) : (
                  <ChevronRight className="h-3 w-3 shrink-0 ff-text-subtle" />
                )
              ) : (
                <span className="w-3 shrink-0" />
              )}
              {renderFileIcon(node, isOpen)}
              <span className="truncate">{node.name}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Unsaved" />}
              {!node.isDirectory && (
                <span className="hidden group-hover:inline ff-mono text-[10px] ff-text-subtle">
                  {formatBytes(new Blob([node.content]).size)}
                </span>
              )}
            </div>
          </div>
          {node.isDirectory && isOpen && renderTree(node.path, depth + 1)}
        </div>
      );
    });
  };

  const closeContext = () => setContextMenu(null);

  return (
    <div
      className="flex h-full min-h-0 flex-col ff-surface"
      onClick={closeContext}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOverDir('');
      }}
      onDrop={(e) => handleDropOnDir(e, '')}
    >
      {/* Header */}
      <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border-subtle px-3">
        <span className="text-[11px] font-semibold ff-text-muted truncate" title={projectName}>
          {projectName}
        </span>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onCreateFile('')}
            title="New File"
            className="rounded p-1 ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onCreateFolder('')}
            title="New Folder"
            className="rounded p-1 ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import files"
            className="rounded p-1 ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onImportFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Filter input */}
      <div className="px-2 py-1.5 border-b ff-border-subtle">
        <div className="flex items-center gap-1.5 rounded-md border ff-border ff-bg px-2 py-1">
          <Search className="h-3 w-3 ff-text-subtle shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter files..."
            className="w-full bg-transparent text-xs ff-text placeholder:ff-text-subtle focus:outline-none"
          />
        </div>
      </div>

      {/* Multi-selection action bar */}
      {selectedIds.size > 1 && (
        <div className="flex items-center justify-between px-3 py-1.5 text-[11px] ff-accent-soft ff-text border-b ff-border-subtle">
          <span>{selectedIds.size} selected</span>
          <button
            type="button"
            onClick={() => {
              const items = files.filter((f) => selectedIds.has(f.id));
              onDeleteItems(items);
              setSelectedIds(new Set());
            }}
            className="text-red-500 hover:text-red-400 font-medium"
          >
            Delete
          </button>
        </div>
      )}

      {/* File Tree */}
      <div
        className={`flex-1 overflow-y-auto py-1 ${dragOverDir === '' ? 'bg-blue-500/10' : ''}`}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenu({ x: e.clientX, y: e.clientY, file: null });
        }}
      >
        {query.trim() ? (
          sortedFiles.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs ff-text-subtle">No matching files.</p>
          ) : (
            sortedFiles.map((file) => (
              <div
                key={file.id}
                onClick={() => onSelectFile(file.id)}
                className={`flex h-7 cursor-pointer items-center gap-2 px-3 text-xs ${
                  file.id === activeFileId
                    ? 'ff-accent-soft ff-text font-medium'
                    : 'ff-text-muted hover:ff-text ff-hover'
                }`}
              >
                {renderFileIcon(file, false)}
                <span className="truncate">{file.path}</span>
              </div>
            ))
          )
        ) : (
          renderTree('', 0)
        )}
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          className="fixed z-50 w-48 rounded-lg border ff-border ff-surface-elevated py-1 shadow-2xl text-xs"
          style={{
            left: Math.min(contextMenu.x, window.innerWidth - 200),
            top: Math.min(contextMenu.y, window.innerHeight - 280),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {(() => {
            const f = contextMenu.file;
            const targetDir = f ? (f.isDirectory ? f.path : getParentPath(f.path)) : '';
            return (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onCreateFile(targetDir);
                    closeContext();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                >
                  <FilePlus2 className="h-3.5 w-3.5 ff-text-subtle" /> New File
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCreateFolder(targetDir);
                    closeContext();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                >
                  <FolderPlus className="h-3.5 w-3.5 ff-text-subtle" /> New Folder
                </button>
                {clipboard && (
                  <button
                    type="button"
                    onClick={() => {
                      onPasteItem(clipboard.id, targetDir, clipboard.mode);
                      if (clipboard.mode === 'cut') setClipboard(null);
                      closeContext();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                  >
                    <Copy className="h-3.5 w-3.5 ff-text-subtle" /> Paste Here
                  </button>
                )}
                {f && (
                  <>
                    <div className="my-1 border-t ff-border-subtle" />
                    <button
                      type="button"
                      onClick={() => {
                        onRenameItem(f);
                        closeContext();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                    >
                      <Pencil className="h-3.5 w-3.5 ff-text-subtle" /> Rename
                    </button>
                    {!f.isDirectory && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDuplicateFile(f);
                            closeContext();
                          }}
                          className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                        >
                          <Copy className="h-3.5 w-3.5 ff-text-subtle" /> Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClipboard({ id: f.id, mode: 'copy' });
                            closeContext();
                          }}
                          className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                        >
                          <Copy className="h-3.5 w-3.5 ff-text-subtle" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClipboard({ id: f.id, mode: 'cut' });
                            closeContext();
                          }}
                          className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                        >
                          <Scissors className="h-3.5 w-3.5 ff-text-subtle" /> Cut
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onExportFile(f);
                            closeContext();
                          }}
                          className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                        >
                          <Download className="h-3.5 w-3.5 ff-text-subtle" /> Download
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onCopyPath(joinPath('', f.path));
                        closeContext();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                    >
                      <Info className="h-3.5 w-3.5 ff-text-subtle" /> Copy Path
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onShowProperties(f);
                        closeContext();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 ff-text ff-hover"
                    >
                      <Info className="h-3.5 w-3.5 ff-text-subtle" /> Properties
                    </button>
                    <div className="my-1 border-t ff-border-subtle" />
                    <button
                      type="button"
                      onClick={() => {
                        const targets = selectedIds.has(f.id) && selectedIds.size > 1
                          ? files.filter((x) => selectedIds.has(x.id))
                          : [f];
                        onDeleteItems(targets);
                        closeContext();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </>
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};
