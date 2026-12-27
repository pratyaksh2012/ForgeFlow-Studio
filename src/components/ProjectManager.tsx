import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  BookmarkPlus,
  Copy,
  Download,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Project, ProjectFolder, ProjectTemplate } from '../types/ide';
import { formatBytes, formatDate, formatRelativeTime, getProjectSizeBytes } from '../utils/id';

interface ProjectManagerProps {
  open: boolean;
  projects: Project[];
  activeProjectId: string;
  folders: ProjectFolder[];
  templates: ProjectTemplate[];
  onClose: () => void;
  onOpenProject: (id: string) => void;
  onCreateFromTemplate: (tpl: ProjectTemplate, name: string, folderId: string | null) => void;
  onRenameProject: (project: Project) => void;
  onDuplicateProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
  onToggleFavorite: (id: string) => void;
  onToggleArchive: (id: string) => void;
  onExportZip: (project: Project) => void;
  onImportZip: (file: File) => void;
  onCreateFolder: (name: string) => void;
  onMoveToFolder: (projectId: string, folderId: string | null) => void;
  onSaveAsTemplate: (project: Project) => void;
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({
  open,
  projects,
  activeProjectId,
  folders,
  templates,
  onClose,
  onOpenProject,
  onCreateFromTemplate,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onToggleFavorite,
  onToggleArchive,
  onExportZip,
  onImportZip,
  onCreateFolder,
  onMoveToFolder,
  onSaveAsTemplate,
}) => {
  const [tab, setTab] = useState<'projects' | 'templates'>('projects');
  const [filter, setFilter] = useState<'all' | 'recent' | 'favorites' | 'archived' | string>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'size' | 'created'>('updated');
  const [newName, setNewName] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFolderForNew, setSelectedFolderForNew] = useState<string>('');
  const zipRef = useRef<HTMLInputElement>(null);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = projects.filter((p) => {
      if (filter === 'archived') return p.archived;
      if (p.archived) return false;
      if (filter === 'favorites') return p.favorite;
      if (filter !== 'all' && filter !== 'recent') return p.folderId === filter;
      return true;
    });

    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.language.toLowerCase().includes(q) ||
          p.framework.toLowerCase().includes(q)
      );
    }

    list = [...list].sort((a, b) => {
      if (filter === 'recent' || sortBy === 'updated') return b.lastOpenedAt - a.lastOpenedAt;
      if (sortBy === 'created') return b.createdAt - a.createdAt;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return getProjectSizeBytes(b.files) - getProjectSizeBytes(a.files);
    });

    return list;
  }, [projects, filter, query, sortBy]);

  if (!open) return null;

  const runtimeLabel = (mode: Project['runtimeMode']) => {
    if (mode === 'browser') return 'Executable in browser';
    if (mode === 'browser-shim') return 'Browser shim';
    return 'External runtime required';
  };

  const runtimeClass = (mode: Project['runtimeMode']) => {
    if (mode === 'browser') return 'text-emerald-600 dark:text-emerald-400';
    if (mode === 'browser-shim') return 'text-cyan-600 dark:text-cyan-400';
    return 'text-amber-600 dark:text-amber-400';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex h-[84vh] w-full max-w-5xl flex-col rounded-xl border ff-border ff-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b ff-border px-5 py-3.5">
          <div className="flex items-center gap-5">
            <h2 className="text-base font-semibold ff-text">Projects</h2>
            <div className="flex rounded-lg ff-surface-alt p-0.5 border ff-border-subtle">
              <button
                type="button"
                onClick={() => setTab('projects')}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  tab === 'projects' ? 'ff-surface-elevated ff-text shadow-sm' : 'ff-text-subtle'
                }`}
              >
                All Projects ({projects.filter((p) => !p.archived).length})
              </button>
              <button
                type="button"
                onClick={() => setTab('templates')}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  tab === 'templates' ? 'ff-surface-elevated ff-text shadow-sm' : 'ff-text-subtle'
                }`}
              >
                New from Template
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => zipRef.current?.click()}
              className="flex items-center gap-1.5 rounded-lg border ff-border px-3 py-1.5 text-xs font-medium ff-text ff-hover whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" /> Import ZIP
            </button>
            <input
              ref={zipRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportZip(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => setTab('templates')}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> New Project
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-md p-1.5 ff-text-subtle hover:ff-text ff-hover"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {tab === 'projects' ? (
          <div className="flex flex-1 min-h-0 overflow-hidden">
            {/* Sidebar filters */}
            <aside className="w-52 shrink-0 border-r ff-border-subtle ff-surface-alt p-3 flex flex-col gap-3 overflow-y-auto">
              <div className="space-y-0.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'All Projects' },
                    { id: 'recent', label: 'Recent' },
                    { id: 'favorites', label: 'Favorites' },
                    { id: 'archived', label: 'Archived' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
                      filter === item.id ? 'ff-accent-soft ff-accent-text font-medium' : 'ff-text-muted ff-hover'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="border-t ff-border pt-3">
                <div className="mb-1.5 text-[11px] font-semibold ff-text-subtle">Folders</div>
                <div className="space-y-0.5 text-xs">
                  {folders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setFilter(folder.id)}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left ${
                        filter === folder.id ? 'ff-accent-soft ff-accent-text font-medium' : 'ff-text-muted ff-hover'
                      }`}
                    >
                      <span className="truncate">{folder.name}</span>
                      <span className="ff-mono text-[10px] ff-text-subtle">
                        {projects.filter((p) => p.folderId === folder.id && !p.archived).length}
                      </span>
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newFolderName.trim()) return;
                    onCreateFolder(newFolderName.trim());
                    setNewFolderName('');
                  }}
                  className="mt-2 flex gap-1"
                >
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="New folder"
                    className="w-full min-w-0 rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-text"
                  />
                  <button
                    type="submit"
                    title="Create folder"
                    className="rounded border ff-border px-1.5 ff-text-muted ff-hover shrink-0"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </aside>

            {/* Project list */}
            <div className="flex flex-1 flex-col min-w-0">
              <div className="flex items-center justify-between gap-3 border-b ff-border-subtle px-4 py-2.5">
                <div className="flex flex-1 max-w-sm items-center gap-2 rounded-lg border ff-border ff-bg px-2.5 py-1.5">
                  <Search className="h-3.5 w-3.5 ff-text-subtle" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search projects, language, framework..."
                    className="w-full bg-transparent text-xs ff-text placeholder:ff-text-subtle focus:outline-none"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="rounded-lg border ff-border ff-bg px-2.5 py-1.5 text-xs ff-text"
                >
                  <option value="updated">Sort: Last opened</option>
                  <option value="name">Sort: Name</option>
                  <option value="created">Sort: Created</option>
                  <option value="size">Sort: Size</option>
                </select>
              </div>

              <div className="flex-1 overflow-y-auto divide-y ff-border-subtle">
                {filteredProjects.length === 0 ? (
                  <div className="py-16 text-center text-sm ff-text-subtle">
                    No projects match this filter.
                  </div>
                ) : (
                  filteredProjects.map((proj) => {
                    const size = formatBytes(getProjectSizeBytes(proj.files));
                    const isActive = proj.id === activeProjectId;
                    return (
                      <div
                        key={proj.id}
                        className={`flex items-center justify-between gap-4 px-5 py-3.5 transition-colors ff-hover ${
                          isActive ? 'ff-accent-soft' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onOpenProject(proj.id);
                            onClose();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm ff-text truncate">{proj.name}</span>
                            {isActive && (
                              <span className="text-[11px] ff-accent-text font-medium">Open</span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] ff-text-subtle">
                            <span>{proj.language}</span>
                            <span aria-hidden="true">·</span>
                            <span>{proj.framework}</span>
                            <span aria-hidden="true">·</span>
                            <span className={runtimeClass(proj.runtimeMode)}>{runtimeLabel(proj.runtimeMode)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="ff-mono">{size}</span>
                            <span aria-hidden="true">·</span>
                            <span>Created {formatDate(proj.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>Modified {formatRelativeTime(proj.updatedAt)}</span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {folders.length > 0 && (
                            <select
                              value={proj.folderId || ''}
                              onChange={(e) => onMoveToFolder(proj.id, e.target.value || null)}
                              title="Assign folder"
                              className="hidden md:block rounded border ff-border ff-bg px-1.5 py-1 text-[11px] ff-text-muted max-w-[110px]"
                            >
                              <option value="">No folder</option>
                              {folders.map((f) => (
                                <option key={f.id} value={f.id}>{f.name}</option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(proj.id)}
                            title={proj.favorite ? 'Remove favorite' : 'Favorite'}
                            className={`rounded p-1.5 ff-hover ${proj.favorite ? 'text-amber-400' : 'ff-text-subtle'}`}
                          >
                            <Star className={`h-3.5 w-3.5 ${proj.favorite ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveAsTemplate(proj)}
                            title="Save as custom template"
                            className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover"
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRenameProject(proj)}
                            title="Rename"
                            className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(proj)}
                            title="Duplicate"
                            className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onExportZip(proj)}
                            title="Export ZIP"
                            className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleArchive(proj.id)}
                            title={proj.archived ? 'Restore from archive' : 'Archive'}
                            className="rounded p-1.5 ff-text-subtle hover:ff-text ff-hover"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProject(proj)}
                            title="Delete"
                            className="rounded p-1.5 text-red-500/80 hover:text-red-500 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col min-h-0 overflow-y-auto p-5 gap-5">
            <div className="flex flex-wrap items-end gap-3 pb-4 border-b ff-border-subtle">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-xs font-medium ff-text-muted mb-1">Project Name (optional)</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="My Awesome Project"
                  className="w-full rounded-lg border ff-border ff-bg px-3 py-2 text-sm ff-text"
                />
              </div>
              {folders.length > 0 && (
                <div>
                  <label className="block text-xs font-medium ff-text-muted mb-1">Folder</label>
                  <select
                    value={selectedFolderForNew}
                    onChange={(e) => setSelectedFolderForNew(e.target.value)}
                    className="rounded-lg border ff-border ff-bg px-3 py-2 text-sm ff-text"
                  >
                    <option value="">Root</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between rounded-xl border ff-border ff-bg p-4 hover:border-blue-500/60 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold ff-text">{tpl.name}</h3>
                    </div>
                    <p className="mt-1 text-[11px] ff-text-subtle">
                      <span>{tpl.framework}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={runtimeClass(tpl.runtimeMode)}>{runtimeLabel(tpl.runtimeMode)}</span>
                      {tpl.isCustom && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-violet-400">Custom template</span>
                        </>
                      )}
                    </p>
                    <p className="mt-2.5 text-xs ff-text-muted leading-relaxed">{tpl.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateFromTemplate(tpl, newName.trim() || tpl.name, selectedFolderForNew || null);
                      setNewName('');
                      onClose();
                    }}
                    className="mt-4 w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
                  >
                    Create Project
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
