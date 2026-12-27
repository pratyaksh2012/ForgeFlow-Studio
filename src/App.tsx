import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Blocks,
  Bug,
  FolderTree,
  History,
  Image as ImageIcon,
  LayoutPanelLeft,
  Search,
  Settings,
} from 'lucide-react';
import type {
  ActivityView,
  AssetItem,
  BottomPanelTab,
  ConsoleEntry,
  Diagnostic,
  EditorSettings,
  ExtensionItem,
  Project,
  ProjectFile,
  ProjectFolder,
  ProjectSnapshot,
  ProjectTemplate,
  TestChecklistItem,
  WorkspaceMode,
} from './types/ide';
import { db, DEFAULT_SETTINGS, loadSettings, saveSettings } from './utils/storage';
import {
  createSeedAssets,
  createSeedProjects,
  instantiateTemplate,
  STARTER_TEMPLATES,
} from './utils/templates';
import { DEFAULT_EXTENSIONS } from './utils/extensions';
import { analyzeProject } from './utils/diagnostics';
import { formatCode } from './utils/formatter';
import { detectLanguage, getLanguageLabel } from './utils/fileIcons';
import {
  createId,
  formatBytes,
  formatDate,
  getBaseName,
  getParentPath,
  joinPath,
  normalizePath,
} from './utils/id';
import { downloadSingleFile, exportProjectZip, importProjectZip } from './utils/zip';
import { TopBar } from './components/TopBar';
import { StatusBar } from './components/StatusBar';
import { FileExplorer } from './components/FileExplorer';
import { CodeEditor } from './components/CodeEditor';
import { LivePreview } from './components/LivePreview';
import { TerminalPanel } from './components/TerminalPanel';
import { RightInspector } from './components/RightInspector';
import { GlobalSearchPanel } from './components/GlobalSearchPanel';
import { VisualBuilder } from './components/VisualBuilder';
import { ProjectManager } from './components/ProjectManager';
import { VersionControl } from './components/VersionControl';
import { AssetManager } from './components/AssetManager';
import { ExtensionMarketplace } from './components/ExtensionMarketplace';
import { SettingsModal } from './components/SettingsModal';
import { ConfirmModal } from './components/ConfirmModal';

interface ModalState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  inputLabel?: string;
  inputDefault?: string;
  inputPlaceholder?: string;
  onConfirm: (value?: string) => void;
}

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<EditorSettings>(() => loadSettings());
  const [projects, setProjects] = useState<Project[]>([]);
  const [folders, setFolders] = useState<ProjectFolder[]>([]);
  const [customTemplates, setCustomTemplates] = useState<ProjectTemplate[]>([]);
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [extensions, setExtensions] = useState<ExtensionItem[]>(DEFAULT_EXTENSIONS);

  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [openFileIds, setOpenFileIds] = useState<string[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [dirtyFileIds, setDirtyFileIds] = useState<Set<string>>(new Set());
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);

  const [activity, setActivity] = useState<ActivityView>('explorer');
  const [mode, setMode] = useState<WorkspaceMode>('split');
  const [bottomTab, setBottomTab] = useState<BottomPanelTab>('terminal');
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [zenActive, setZenActive] = useState(false);

  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [previewRefreshNonce, setPreviewRefreshNonce] = useState(0);
  const [jumpTarget, setJumpTarget] = useState<{ fileId: string; line: number; col: number; nonce: number } | null>(null);
  const [pendingInsert, setPendingInsert] = useState<{ text: string; nonce: number } | null>(null);

  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [runtimeDiagnostics, setRuntimeDiagnostics] = useState<Diagnostic[]>([]);
  const [outputLines, setOutputLines] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<TestChecklistItem[]>([
    { id: 'chk-1', label: 'No HTML, CSS, JS, or JSON syntax errors', passed: true, auto: true },
    { id: 'chk-2', label: 'Verify layout at desktop, tablet, and mobile viewports', passed: false },
    { id: 'chk-3', label: 'Confirm interactive buttons and forms trigger expected console logs', passed: false },
    { id: 'chk-4', label: 'Save a local checkpoint snapshot before exporting ZIP', passed: false },
  ]);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [propertiesFile, setPropertiesFile] = useState<ProjectFile | null>(null);

  const zipImportInputRef = useRef<HTMLInputElement>(null);
  const prevLayoutRef = useRef<{ exp: boolean; bot: boolean; right: boolean } | null>(null);

  const notify = useCallback(
    (msg: string) => {
      setOutputLines((prev) => [...prev.slice(-150), `[${new Date().toLocaleTimeString()}] ${msg}`]);
      if (settings.notifications) {
        setToast(msg);
      }
    },
    [settings.notifications]
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply dual theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    saveSettings(settings);
  }, [settings]);

  // Initial IndexedDB hydration
  useEffect(() => {
    let alive = true;
    (async () => {
      const [storedProjects, storedFolders, storedSnaps, storedAssets, storedCustomTpls, storedExts] =
        await Promise.all([
          db.getProjects(),
          db.getFolders(),
          db.getSnapshots(),
          db.getAssets(),
          db.getCustomTemplates(),
          db.getExtensions(),
        ]);

      if (!alive) return;

      let loadedProjects = storedProjects;
      let loadedAssets = storedAssets;

      if (loadedProjects.length === 0) {
        loadedProjects = createSeedProjects();
        await db.saveAllProjects(loadedProjects);
        const seedAssets = createSeedAssets(loadedProjects[0].id);
        loadedAssets = seedAssets;
        for (const a of seedAssets) await db.saveAsset(a);
      }

      const sorted = [...loadedProjects].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);
      const initialProject = sorted.find((p) => !p.archived) ?? sorted[0];
      const entryFile =
        initialProject.files.find((f) => !f.isDirectory && f.path === initialProject.entryFile) ||
        initialProject.files.find((f) => !f.isDirectory);
      const secondFile = initialProject.files.find(
        (f) => !f.isDirectory && f.id !== entryFile?.id && (f.language === 'javascript' || f.language === 'css')
      );

      setProjects(loadedProjects);
      setFolders(storedFolders);
      setSnapshots(storedSnaps);
      setAssets(loadedAssets);
      setCustomTemplates(storedCustomTpls);
      setExtensions(storedExts.length > 0 ? storedExts : DEFAULT_EXTENSIONS);
      setActiveProjectId(initialProject.id);
      const initialTabs = [entryFile?.id, secondFile?.id].filter((x): x is string => Boolean(x));
      setOpenFileIds(initialTabs);
      setActiveFileId(entryFile?.id ?? null);
      setHydrated(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const activeFile = useMemo(
    () => activeProject?.files.find((f) => f.id === activeFileId && !f.isDirectory),
    [activeProject, activeFileId]
  );

  const extEnabled = useCallback(
    (key: ExtensionItem['featureKey']) =>
      extensions.some((e) => e.featureKey === key && e.installed && e.enabled),
    [extensions]
  );

  // Live diagnostics computation
  const staticDiagnostics = useMemo(() => {
    if (!activeProject) return [];
    return analyzeProject(activeProject.files, {
      a11yAudit: extEnabled('a11y-audit'),
      jsonValidator: extEnabled('json-validator'),
    });
  }, [activeProject, extEnabled]);

  const diagnostics = useMemo(
    () => [...runtimeDiagnostics, ...staticDiagnostics],
    [runtimeDiagnostics, staticDiagnostics]
  );

  // Keep auto checklist item in sync with diagnostics
  useEffect(() => {
    const errCount = diagnostics.filter((d) => d.severity === 'error').length;
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === 'chk-1'
          ? {
              ...item,
              passed: errCount === 0,
              detail: errCount === 0 ? 'All static & runtime checks clean' : `${errCount} error(s) found`,
            }
          : item
      )
    );
  }, [diagnostics]);

  const updateSettings = useCallback((patch: Partial<EditorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const mutateProject = useCallback(
    (projectId: string, updater: (p: Project) => Project, markSaved = false) => {
      setProjects((prev) => {
        const next = prev.map((p) => {
          if (p.id !== projectId) return p;
          const updated = updater(p);
          if (markSaved) {
            void db.saveProject(updated);
          }
          return updated;
        });
        return next;
      });
    },
    []
  );

  // Save active project to IndexedDB
  const saveAllNow = useCallback(
    (formatFirst = false) => {
      if (!activeProject) return;
      let targetProject = activeProject;
      if (formatFirst && activeFile && extEnabled('auto-format-on-save')) {
        const res = formatCode(activeFile.content, activeFile.language, settings.tabSize);
        if (res.changed && !res.error) {
          targetProject = {
            ...activeProject,
            updatedAt: Date.now(),
            files: activeProject.files.map((f) =>
              f.id === activeFile.id ? { ...f, content: res.formatted, updatedAt: Date.now() } : f
            ),
          };
          setProjects((prev) => prev.map((p) => (p.id === targetProject.id ? targetProject : p)));
        }
      }
      void db.saveProject({ ...targetProject, updatedAt: Date.now() });
      setDirtyFileIds(new Set());
      setLastSavedAt(Date.now());
      notify('Saved workspace changes locally.');
    },
    [activeProject, activeFile, extEnabled, settings.tabSize, notify]
  );

  // Auto-save debounce
  useEffect(() => {
    if (!hydrated || !settings.autoSave || dirtyFileIds.size === 0 || !activeProject) return;
    const t = setTimeout(() => {
      void db.saveProject(activeProject);
      setDirtyFileIds(new Set());
      setLastSavedAt(Date.now());
    }, settings.autoSaveDelay);
    return () => clearTimeout(t);
  }, [hydrated, settings.autoSave, settings.autoSaveDelay, dirtyFileIds, activeProject]);

  const handleOpenProject = useCallback(
    (id: string) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      const now = Date.now();
      const updated = { ...target, lastOpenedAt: now };
      setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
      void db.saveProject(updated);
      setActiveProjectId(id);
      const entry =
        target.files.find((f) => !f.isDirectory && f.path === target.entryFile) ||
        target.files.find((f) => !f.isDirectory);
      setOpenFileIds(entry ? [entry.id] : []);
      setActiveFileId(entry?.id ?? null);
      setDirtyFileIds(new Set());
      setRuntimeDiagnostics([]);
      setConsoleEntries([]);
      setPreviewRefreshNonce((n) => n + 1);
      notify(`Opened project "${target.name}".`);
    },
    [projects, notify]
  );

  const handleSelectFile = useCallback(
    (id: string) => {
      setActiveFileId(id);
      setOpenFileIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      if (mode === 'visual' || mode === 'preview') setMode('split');
    },
    [mode]
  );

  const handleCloseTab = useCallback(
    (id: string) => {
      setOpenFileIds((prev) => {
        const next = prev.filter((x) => x !== id);
        if (activeFileId === id) {
          setActiveFileId(next[next.length - 1] ?? null);
        }
        return next;
      });
    },
    [activeFileId]
  );

  const handleChangeFileContent = useCallback(
    (fileId: string, content: string) => {
      if (!activeProject) return;
      const now = Date.now();
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProject.id
            ? {
                ...p,
                updatedAt: now,
                files: p.files.map((f) => (f.id === fileId ? { ...f, content, updatedAt: now } : f)),
              }
            : p
        )
      );
      setDirtyFileIds((prev) => new Set(prev).add(fileId));
    },
    [activeProject]
  );

  const handleFormatActive = useCallback(() => {
    if (!activeProject || !activeFile) return;
    const res = formatCode(activeFile.content, activeFile.language, settings.tabSize);
    if (res.error) {
      notify(`Format failed: ${res.error}`);
      return;
    }
    if (res.changed) {
      handleChangeFileContent(activeFile.id, res.formatted);
      notify(`Formatted ${activeFile.name}.`);
    } else {
      notify(`${activeFile.name} is already formatted.`);
    }
  }, [activeProject, activeFile, settings.tabSize, handleChangeFileContent, notify]);

  const createFileDirect = useCallback(
    (fullPath: string, content = ''): string => {
      if (!activeProject) return 'No active project.';
      const clean = normalizePath(fullPath);
      if (!clean) return 'Invalid file path.';
      if (activeProject.files.some((f) => normalizePath(f.path) === clean)) {
        return `Error: "${clean}" already exists.`;
      }
      const now = Date.now();
      const newFiles: ProjectFile[] = [];
      const parent = getParentPath(clean);
      if (parent) {
        const parts = parent.split('/');
        let cur = '';
        for (const part of parts) {
          cur = cur ? `${cur}/${part}` : part;
          if (!activeProject.files.some((f) => normalizePath(f.path) === cur)) {
            newFiles.push({
              id: createId('dir'),
              path: cur,
              name: part,
              isDirectory: true,
              content: '',
              language: 'text',
              createdAt: now,
              updatedAt: now,
            });
          }
        }
      }
      const file: ProjectFile = {
        id: createId('file'),
        path: clean,
        name: getBaseName(clean),
        isDirectory: false,
        content,
        language: detectLanguage(clean),
        createdAt: now,
        updatedAt: now,
      };
      newFiles.push(file);

      mutateProject(
        activeProject.id,
        (p) => ({ ...p, updatedAt: now, files: [...p.files, ...newFiles] }),
        true
      );
      setOpenFileIds((prev) => [...prev, file.id]);
      setActiveFileId(file.id);
      notify(`Created ${clean}`);
      return `Created ${clean}`;
    },
    [activeProject, mutateProject, notify]
  );

  const createFolderDirect = useCallback(
    (fullPath: string): string => {
      if (!activeProject) return 'No active project.';
      const clean = normalizePath(fullPath);
      if (!clean) return 'Invalid folder path.';
      if (activeProject.files.some((f) => normalizePath(f.path) === clean)) {
        return `Error: "${clean}" already exists.`;
      }
      const now = Date.now();
      const dir: ProjectFile = {
        id: createId('dir'),
        path: clean,
        name: getBaseName(clean),
        isDirectory: true,
        content: '',
        language: 'text',
        createdAt: now,
        updatedAt: now,
      };
      mutateProject(activeProject.id, (p) => ({ ...p, updatedAt: now, files: [...p.files, dir] }), true);
      notify(`Created folder ${clean}/`);
      return `Created folder ${clean}/`;
    },
    [activeProject, mutateProject, notify]
  );

  const promptCreateFile = useCallback(
    (parentDir = '') => {
      setModal({
        open: true,
        title: 'Create New File',
        description: parentDir
          ? `Create a file inside "${parentDir}/".`
          : 'Enter a filename or relative path (e.g. src/utils.js).',
        confirmLabel: 'Create File',
        inputLabel: 'File path',
        inputDefault: parentDir ? `${parentDir}/` : '',
        inputPlaceholder: 'index.html',
        onConfirm: (val) => {
          setModal(null);
          if (val) createFileDirect(val);
        },
      });
    },
    [createFileDirect]
  );

  const promptCreateFolder = useCallback(
    (parentDir = '') => {
      setModal({
        open: true,
        title: 'Create New Folder',
        description: 'Enter a folder name.',
        confirmLabel: 'Create Folder',
        inputLabel: 'Folder path',
        inputDefault: parentDir ? `${parentDir}/` : '',
        inputPlaceholder: 'components',
        onConfirm: (val) => {
          setModal(null);
          if (val) createFolderDirect(val);
        },
      });
    },
    [createFolderDirect]
  );

  const handleRenameItem = useCallback(
    (item: ProjectFile) => {
      setModal({
        open: true,
        title: `Rename ${item.isDirectory ? 'Folder' : 'File'}`,
        description: `Enter a new name for "${item.name}".`,
        confirmLabel: 'Rename',
        inputLabel: 'New name',
        inputDefault: item.name,
        onConfirm: (val) => {
          setModal(null);
          if (!val || !activeProject) return;
          const newPath = joinPath(getParentPath(item.path), val);
          if (newPath === item.path) return;
          mutateProject(
            activeProject.id,
            (p) => ({
              ...p,
              updatedAt: Date.now(),
              entryFile: p.entryFile === item.path ? newPath : p.entryFile,
              files: p.files.map((f) => {
                if (f.id === item.id) {
                  return {
                    ...f,
                    name: val,
                    path: newPath,
                    language: f.isDirectory ? 'text' : detectLanguage(newPath),
                    updatedAt: Date.now(),
                  };
                }
                if (item.isDirectory && f.path.startsWith(`${item.path}/`)) {
                  const subPath = newPath + f.path.slice(item.path.length);
                  return { ...f, path: subPath, updatedAt: Date.now() };
                }
                return f;
              }),
            }),
            true
          );
          notify(`Renamed to ${val}`);
        },
      });
    },
    [activeProject, mutateProject, notify]
  );

  const handleDeleteItems = useCallback(
    (targets: ProjectFile[]) => {
      if (!activeProject || targets.length === 0) return;
      const hasImportant = targets.some(
        (t) => t.protected || t.path === activeProject.entryFile || t.name === 'index.html' || t.name === 'package.json'
      );
      setModal({
        open: true,
        title: targets.length === 1 ? `Delete "${targets[0].name}"?` : `Delete ${targets.length} items?`,
        description: hasImportant
          ? 'Warning: this selection includes an important project entry or config file. Deleting it may prevent the project from running.'
          : 'This action removes the selected file(s) from the project. You can restore them later only if saved in a local checkpoint snapshot.',
        confirmLabel: 'Delete',
        danger: true,
        onConfirm: () => {
          setModal(null);
          const removePaths = new Set(targets.map((t) => normalizePath(t.path)));
          mutateProject(
            activeProject.id,
            (p) => {
              const remaining = p.files.filter((f) => {
                const fp = normalizePath(f.path);
                if (removePaths.has(fp)) return false;
                for (const rp of removePaths) {
                  if (fp.startsWith(`${rp}/`)) return false;
                }
                return true;
              });
              return { ...p, updatedAt: Date.now(), files: remaining };
            },
            true
          );
          const removedIds = new Set(targets.map((t) => t.id));
          setOpenFileIds((prev) => prev.filter((id) => !removedIds.has(id)));
          if (activeFileId && removedIds.has(activeFileId)) setActiveFileId(null);
          notify(`Deleted ${targets.length} item(s).`);
        },
      });
    },
    [activeProject, activeFileId, mutateProject, notify]
  );

  const handleMoveItem = useCallback(
    (sourcePath: string, targetDir: string) => {
      if (!activeProject) return;
      const src = activeProject.files.find((f) => normalizePath(f.path) === normalizePath(sourcePath));
      if (!src) return;
      const newPath = joinPath(targetDir, src.name);
      if (newPath === src.path) return;
      if (activeProject.files.some((f) => normalizePath(f.path) === newPath)) {
        notify(`Cannot move: "${newPath}" already exists.`);
        return;
      }
      mutateProject(
        activeProject.id,
        (p) => ({
          ...p,
          updatedAt: Date.now(),
          files: p.files.map((f) => {
            if (f.id === src.id) return { ...f, path: newPath, updatedAt: Date.now() };
            if (src.isDirectory && f.path.startsWith(`${src.path}/`)) {
              return { ...f, path: newPath + f.path.slice(src.path.length), updatedAt: Date.now() };
            }
            return f;
          }),
        }),
        true
      );
      notify(`Moved to ${newPath}`);
    },
    [activeProject, mutateProject, notify]
  );

  const handleDuplicateFile = useCallback(
    (file: ProjectFile) => {
      if (!activeProject || file.isDirectory) return;
      const dot = file.name.lastIndexOf('.');
      const copyName = dot > 0 ? `${file.name.slice(0, dot)}-copy${file.name.slice(dot)}` : `${file.name}-copy`;
      createFileDirect(joinPath(getParentPath(file.path), copyName), file.content);
    },
    [activeProject, createFileDirect]
  );

  const handlePasteItem = useCallback(
    (sourceId: string, targetDir: string, modeType: 'copy' | 'cut') => {
      if (!activeProject) return;
      const src = activeProject.files.find((f) => f.id === sourceId);
      if (!src) return;
      if (modeType === 'cut') {
        handleMoveItem(src.path, targetDir);
      } else if (!src.isDirectory) {
        let candidate = joinPath(targetDir, src.name);
        if (activeProject.files.some((f) => normalizePath(f.path) === candidate)) {
          const dot = src.name.lastIndexOf('.');
          const alt = dot > 0 ? `${src.name.slice(0, dot)}-copy${src.name.slice(dot)}` : `${src.name}-copy`;
          candidate = joinPath(targetDir, alt);
        }
        createFileDirect(candidate, src.content);
      }
    },
    [activeProject, handleMoveItem, createFileDirect]
  );

  const handleCreateSnapshot = useCallback(
    (name: string, note = '', isCheckpoint = true) => {
      if (!activeProject) return;
      const prev = snapshots
        .filter((s) => s.projectId === activeProject.id)
        .sort((a, b) => b.createdAt - a.createdAt)[0];
      const currentFiles = activeProject.files.filter((f) => !f.isDirectory);
      const changedPaths: string[] = [];
      if (!prev) {
        changedPaths.push(...currentFiles.map((f) => f.path));
      } else {
        const prevMap = new Map(prev.files.map((f) => [f.path, f.content]));
        for (const f of currentFiles) {
          if (prevMap.get(f.path) !== f.content) changedPaths.push(f.path);
        }
      }
      const snap: ProjectSnapshot = {
        id: createId('snap'),
        projectId: activeProject.id,
        name,
        note,
        isCheckpoint,
        createdAt: Date.now(),
        files: currentFiles.map((f) => ({ path: f.path, content: f.content, updatedAt: f.updatedAt })),
        changedPaths,
      };
      setSnapshots((s) => [snap, ...s]);
      void db.saveSnapshot(snap);
      setChecklist((c) => c.map((i) => (i.id === 'chk-4' ? { ...i, passed: true } : i)));
      notify(`Saved checkpoint "${name}".`);
    },
    [activeProject, snapshots, notify]
  );

  const handleRestoreSnapshot = useCallback(
    (snap: ProjectSnapshot) => {
      if (!activeProject) return;
      setModal({
        open: true,
        title: `Restore "${snap.name}"?`,
        description: 'Current file contents will be replaced with this checkpoint snapshot.',
        confirmLabel: 'Restore',
        onConfirm: () => {
          setModal(null);
          const now = Date.now();
          const restored: ProjectFile[] = snap.files.map((sf) => ({
            id: createId('file'),
            path: sf.path,
            name: getBaseName(sf.path),
            isDirectory: false,
            content: sf.content,
            language: detectLanguage(sf.path),
            createdAt: now,
            updatedAt: now,
            protected: sf.path === 'index.html' || sf.path === 'package.json',
          }));
          // Preserve directories implied by restored files
          const dirs = new Set<string>();
          for (const rf of restored) {
            const parts = getParentPath(rf.path).split('/').filter(Boolean);
            let cur = '';
            for (const part of parts) {
              cur = cur ? `${cur}/${part}` : part;
              dirs.add(cur);
            }
          }
          const dirNodes: ProjectFile[] = Array.from(dirs).map((d) => ({
            id: createId('dir'),
            path: d,
            name: getBaseName(d),
            isDirectory: true,
            content: '',
            language: 'text',
            createdAt: now,
            updatedAt: now,
          }));
          mutateProject(
            activeProject.id,
            (p) => ({ ...p, updatedAt: now, files: [...dirNodes, ...restored] }),
            true
          );
          const first = restored.find((f) => f.path === activeProject.entryFile) ?? restored[0];
          setOpenFileIds(first ? [first.id] : []);
          setActiveFileId(first?.id ?? null);
          notify(`Restored snapshot "${snap.name}".`);
        },
      });
    },
    [activeProject, mutateProject, notify]
  );

  const handleRestoreSingleFile = useCallback(
    (snap: ProjectSnapshot, filePath: string) => {
      if (!activeProject) return;
      const old = snap.files.find((f) => f.path === filePath);
      if (!old) return;
      const existing = activeProject.files.find((f) => !f.isDirectory && f.path === filePath);
      if (existing) {
        handleChangeFileContent(existing.id, old.content);
        notify(`Restored ${filePath} from "${snap.name}".`);
      } else {
        createFileDirect(filePath, old.content);
      }
    },
    [activeProject, handleChangeFileContent, createFileDirect, notify]
  );

  const handleSyncVisualToProject = useCallback(
    (html: string, css: string) => {
      if (!activeProject) return;
      const now = Date.now();
      mutateProject(
        activeProject.id,
        (p) => {
          const nextFiles = [...p.files];
          const upsert = (path: string, content: string) => {
            const idx = nextFiles.findIndex((f) => !f.isDirectory && normalizePath(f.path) === path);
            if (idx >= 0) {
              nextFiles[idx] = { ...nextFiles[idx], content, updatedAt: now };
            } else {
              nextFiles.push({
                id: createId('file'),
                path,
                name: getBaseName(path),
                isDirectory: false,
                content,
                language: detectLanguage(path),
                createdAt: now,
                updatedAt: now,
                protected: path === 'index.html',
              });
            }
          };
          upsert('index.html', html);
          upsert('styles.css', css);
          if (!nextFiles.some((f) => !f.isDirectory && normalizePath(f.path) === 'script.js')) {
            upsert('script.js', `console.log('Visual layout loaded');\n`);
          }
          return { ...p, runtimeMode: 'browser', entryFile: 'index.html', updatedAt: now, files: nextFiles };
        },
        true
      );
      setPreviewRefreshNonce((n) => n + 1);
      notify('Synced visual layout to index.html and styles.css.');
    },
    [activeProject, mutateProject, notify]
  );

  const handleToggleZen = useCallback(() => {
    setZenActive((prev) => {
      if (!prev) {
        prevLayoutRef.current = {
          exp: settings.showExplorer,
          bot: settings.showBottomPanel,
          right: settings.showRightPanel,
        };
        updateSettings({ showExplorer: false, showBottomPanel: false, showRightPanel: false });
      } else {
        const old = prevLayoutRef.current;
        updateSettings({
          showExplorer: old?.exp ?? true,
          showBottomPanel: old?.bot ?? true,
          showRightPanel: old?.right ?? true,
        });
      }
      return !prev;
    });
  }, [settings.showExplorer, settings.showBottomPanel, settings.showRightPanel, updateSettings]);

  const handleRunPreview = useCallback(() => {
    if (!activeProject) return;
    setRuntimeDiagnostics([]);
    setPreviewRefreshNonce((n) => n + 1);
    if (mode === 'code') setMode('split');
    if (activeProject.runtimeMode === 'external') {
      notify(`${activeProject.name} requires an external runtime (${activeProject.framework}).`);
    } else {
      notify(`Preview reloaded for ${activeProject.name}.`);
    }
  }, [activeProject, mode, notify]);

  const handleImportZipFile = useCallback(
    async (file: File) => {
      try {
        const imported = await importProjectZip(file);
        const now = Date.now();
        const project: Project = {
          id: createId('proj'),
          name: imported.name,
          description: imported.description,
          folderId: null,
          language: imported.language,
          framework: imported.framework,
          runtimeMode: imported.files.some((f) => f.language === 'html') ? 'browser' : 'external',
          runtimeNote: imported.files.some((f) => f.language === 'html')
            ? 'Executes inside the sandboxed browser preview.'
            : 'Export ZIP to execute with your local runtime.',
          templateId: 'custom',
          files: imported.files,
          favorite: false,
          archived: false,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: now,
          entryFile: imported.entryFile,
        };
        setProjects((prev) => [project, ...prev]);
        await db.saveProject(project);
        setActiveProjectId(project.id);
        const entry = project.files.find((f) => !f.isDirectory && f.path === project.entryFile);
        setOpenFileIds(entry ? [entry.id] : []);
        setActiveFileId(entry?.id ?? null);
        notify(`Imported "${project.name}" (${project.files.filter((f) => !f.isDirectory).length} files).`);
      } catch (err) {
        notify(`ZIP import failed: ${err instanceof Error ? err.message : 'Invalid archive'}`);
      }
    },
    [notify]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveAllNow(true);
      } else if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        updateSettings({ showExplorer: !settings.showExplorer });
      } else if (mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        updateSettings({ showBottomPanel: !settings.showBottomPanel });
      } else if (mod && e.key === ',') {
        e.preventDefault();
        setSettingsOpen(true);
      } else if (mod && e.key === 'Enter') {
        e.preventDefault();
        handleRunPreview();
      } else if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        promptCreateFile('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveAllNow, settings.showExplorer, settings.showBottomPanel, updateSettings, handleRunPreview, promptCreateFile]);

  // Smooth panel resize helper
  const startResize = (
    e: React.MouseEvent,
    axis: 'x' | 'y',
    initial: number,
    onUpdate: (next: number) => void,
    invert = false
  ) => {
    e.preventDefault();
    const startPos = axis === 'x' ? e.clientX : e.clientY;
    const onMove = (ev: MouseEvent) => {
      const delta = (axis === 'x' ? ev.clientX : ev.clientY) - startPos;
      onUpdate(initial + (invert ? -delta : delta));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
    };
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleJumpToLine = useCallback((fileId: string, line: number, col: number) => {
    setActiveFileId(fileId);
    setOpenFileIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
    setJumpTarget({ fileId, line, col, nonce: Date.now() });
    if (mode === 'visual' || mode === 'preview') setMode('split');
  }, [mode]);

  const handleJumpToDiagnostic = useCallback(
    (d: Diagnostic) => {
      if (!activeProject) return;
      const target = activeProject.files.find((f) => !f.isDirectory && f.path === d.filePath);
      if (target) handleJumpToLine(target.id, d.line, d.column);
    },
    [activeProject, handleJumpToLine]
  );

  const handleReplaceAll = useCallback(
    (searchText: string, replaceText: string, caseSensitive: boolean): number => {
      if (!activeProject || !searchText) return 0;
      const flags = caseSensitive ? 'g' : 'gi';
      const escaped = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(escaped, flags);
      let count = 0;
      mutateProject(
        activeProject.id,
        (p) => ({
          ...p,
          updatedAt: Date.now(),
          files: p.files.map((f) => {
            if (f.isDirectory) return f;
            const matches = f.content.match(re);
            if (!matches) return f;
            count += matches.length;
            return { ...f, content: f.content.replace(re, replaceText), updatedAt: Date.now() };
          }),
        }),
        true
      );
      if (count > 0) notify(`Replaced ${count} occurrence(s).`);
      return count;
    },
    [activeProject, mutateProject, notify]
  );

  if (!hydrated || !activeProject) {
    return (
      <div className="flex h-full w-full items-center justify-center ff-bg ff-text-muted text-sm">
        Loading FORGEFLOW Studio...
      </div>
    );
  }

  const allTemplates = [...STARTER_TEMPLATES, ...customTemplates];
  const activityItems: Array<{ id: ActivityView; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'explorer', label: 'Explorer', Icon: FolderTree },
    { id: 'search', label: 'Search', Icon: Search },
    { id: 'visual', label: 'Visual Builder', Icon: LayoutPanelLeft },
    { id: 'debug', label: 'Diagnostics', Icon: Bug },
    { id: 'history', label: 'Local History', Icon: History },
    { id: 'assets', label: 'Asset Manager', Icon: ImageIcon },
    { id: 'extensions', label: 'Extensions', Icon: Blocks },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  const handleActivityClick = (id: ActivityView) => {
    if (id === 'settings') {
      setSettingsOpen(true);
      return;
    }
    if (id === 'visual') {
      setMode('visual');
      return;
    }
    if (id === 'debug') {
      updateSettings({ showBottomPanel: true });
      setBottomTab('problems');
      return;
    }
    if (activity === id && settings.showExplorer) {
      updateSettings({ showExplorer: false });
    } else {
      setActivity(id);
      updateSettings({ showExplorer: true });
      if (mode === 'visual') setMode('split');
    }
  };

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;

  return (
    <div className="flex h-full w-full flex-col ff-bg ff-text overflow-hidden">
      {/* Hidden global ZIP input for menu action */}
      <input
        ref={zipImportInputRef}
        type="file"
        accept=".zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportZipFile(f);
          e.target.value = '';
        }}
      />

      <TopBar
        project={activeProject}
        mode={mode}
        settings={settings}
        zenModeEnabled={extEnabled('zen-mode')}
        onModeChange={setMode}
        onOpenProjects={() => setProjectsModalOpen(true)}
        onRunPreview={handleRunPreview}
        onSaveAll={() => saveAllNow(true)}
        onExportZip={() => {
          void exportProjectZip(activeProject, assets);
          notify(`Exported ${activeProject.name}.zip`);
        }}
        onImportZip={() => zipImportInputRef.current?.click()}
        onCreateFile={() => promptCreateFile('')}
        onFormatActive={handleFormatActive}
        onToggleSetting={(key) => updateSettings({ [key]: !settings[key] })}
        onToggleTheme={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
        onOpenSettings={() => setSettingsOpen(true)}
        onCreateSnapshot={() =>
          handleCreateSnapshot(`Checkpoint ${snapshots.filter((s) => s.projectId === activeProject.id).length + 1}`)
        }
        onToggleZen={handleToggleZen}
      />

      {/* Main IDE Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Activity Bar */}
        <aside className="flex w-11 shrink-0 flex-col items-center justify-between border-r ff-border ff-surface py-2">
          <div className="flex flex-col items-center gap-1">
            {activityItems.slice(0, 7).map(({ id, label, Icon }) => {
              const active =
                (id === 'visual' && mode === 'visual') ||
                (id === 'debug' && settings.showBottomPanel && bottomTab === 'problems') ||
                (settings.showExplorer && activity === id && id !== 'visual' && id !== 'debug' && mode !== 'visual');
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleActivityClick(id)}
                  title={label}
                  aria-label={label}
                  className={`relative flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                    active ? 'ff-accent-soft ff-accent-text' : 'ff-text-subtle hover:ff-text ff-hover'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {id === 'debug' && errorCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                      {errorCount > 9 ? '9+' : errorCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Workspace Settings"
            aria-label="Workspace Settings"
            className="flex h-8 w-8 items-center justify-center rounded-md ff-text-subtle hover:ff-text ff-hover transition-colors"
          >
            <Settings className="h-[18px] w-[18px]" />
          </button>
        </aside>

        {/* Visual Mode takes full studio viewport */}
        {mode === 'visual' ? (
          <div className="flex-1 min-w-0 min-h-0">
            <VisualBuilder
              projectName={activeProject.name}
              onSyncToProject={handleSyncVisualToProject}
              onOpenCodeMode={() => setMode('split')}
            />
          </div>
        ) : (
          <>
            {/* Resizable Left Sidebar */}
            {settings.showExplorer && (
              <>
                <div
                  style={{ width: `${settings.sidebarWidth}px` }}
                  className="hidden md:flex shrink-0 flex-col border-r ff-border min-h-0 overflow-hidden"
                >
                  {activity === 'explorer' && (
                    <FileExplorer
                      projectName={activeProject.name}
                      files={activeProject.files}
                      activeFileId={activeFileId}
                      dirtyFileIds={dirtyFileIds}
                      onSelectFile={handleSelectFile}
                      onCreateFile={promptCreateFile}
                      onCreateFolder={promptCreateFolder}
                      onRenameItem={handleRenameItem}
                      onDeleteItems={handleDeleteItems}
                      onDuplicateFile={handleDuplicateFile}
                      onMoveItem={handleMoveItem}
                      onCopyPath={(p) => {
                        navigator.clipboard?.writeText(p);
                        notify(`Copied path: ${p}`);
                      }}
                      onImportFiles={async (list) => {
                        for (const f of Array.from(list)) {
                          const content = await f.text();
                          createFileDirect(f.name, content);
                        }
                      }}
                      onExportFile={(f) => downloadSingleFile(f.name, f.content)}
                      onShowProperties={(f) => setPropertiesFile(f)}
                      onPasteItem={handlePasteItem}
                    />
                  )}
                  {activity === 'search' && (
                    <GlobalSearchPanel
                      files={activeProject.files}
                      onJumpToMatch={handleJumpToLine}
                      onReplaceAll={handleReplaceAll}
                    />
                  )}
                  {activity === 'history' && (
                    <VersionControl
                      project={activeProject}
                      snapshots={snapshots}
                      onCreateSnapshot={handleCreateSnapshot}
                      onRestoreSnapshot={handleRestoreSnapshot}
                      onRestoreSingleFile={handleRestoreSingleFile}
                      onDeleteSnapshot={(id) => {
                        setSnapshots((prev) => prev.filter((s) => s.id !== id));
                        void db.deleteSnapshot(id);
                      }}
                    />
                  )}
                  {activity === 'assets' && (
                    <AssetManager
                      projectId={activeProject.id}
                      assets={assets}
                      onAddAssets={(items) => {
                        setAssets((prev) => [...items, ...prev]);
                        for (const a of items) void db.saveAsset(a);
                        notify(`Uploaded ${items.length} asset(s).`);
                      }}
                      onRenameAsset={(asset) => {
                        setModal({
                          open: true,
                          title: 'Rename Asset',
                          description: `Enter a new filename for "${asset.name}".`,
                          confirmLabel: 'Rename',
                          inputLabel: 'Asset name',
                          inputDefault: asset.name,
                          onConfirm: (val) => {
                            setModal(null);
                            if (!val) return;
                            const updated = { ...asset, name: val };
                            setAssets((prev) => prev.map((a) => (a.id === asset.id ? updated : a)));
                            void db.saveAsset(updated);
                          },
                        });
                      }}
                      onDeleteAsset={(asset) => {
                        setModal({
                          open: true,
                          title: `Delete "${asset.name}"?`,
                          description: 'Remove this asset from the project library.',
                          confirmLabel: 'Delete',
                          danger: true,
                          onConfirm: () => {
                            setModal(null);
                            setAssets((prev) => prev.filter((a) => a.id !== asset.id));
                            void db.deleteAsset(asset.id);
                          },
                        });
                      }}
                      onCopyPath={(p) => {
                        navigator.clipboard?.writeText(p);
                        notify(`Copied asset path: ${p}`);
                      }}
                    />
                  )}
                  {activity === 'extensions' && (
                    <ExtensionMarketplace
                      extensions={extensions}
                      onInstallToggle={(id) => {
                        setExtensions((prev) => {
                          const next = prev.map((e) =>
                            e.id === id ? { ...e, installed: !e.installed, enabled: !e.installed } : e
                          );
                          void db.saveAllExtensions(next);
                          return next;
                        });
                      }}
                      onEnableToggle={(id) => {
                        setExtensions((prev) => {
                          const next = prev.map((e) => (e.id === id ? { ...e, enabled: !e.enabled } : e));
                          void db.saveAllExtensions(next);
                          return next;
                        });
                      }}
                      onUpdate={(id) => {
                        setExtensions((prev) => {
                          const next = prev.map((e) => (e.id === id ? { ...e, version: e.latestVersion } : e));
                          void db.saveAllExtensions(next);
                          return next;
                        });
                        notify('Extension updated.');
                      }}
                    />
                  )}
                </div>

                {/* Sidebar resize handle */}
                <div
                  onMouseDown={(e) =>
                    startResize(e, 'x', settings.sidebarWidth, (n) =>
                      updateSettings({ sidebarWidth: Math.max(180, Math.min(420, n)) })
                    )
                  }
                  className="hidden md:block w-1 shrink-0 cursor-col-resize hover:bg-blue-500/40 transition-colors"
                />
              </>
            )}

            {/* Center Workbench (Editor/Preview + Bottom Terminal) */}
            <div className="flex flex-1 min-w-0 min-h-0 flex-col">
              <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
                {/* Editor Pane */}
                {(mode === 'code' || mode === 'split') && (
                  <div
                    className="min-w-0 min-h-0 flex flex-col"
                    style={{ width: mode === 'split' ? `${settings.splitRatio}%` : '100%' }}
                  >
                    <CodeEditor
                      files={activeProject.files}
                      openFileIds={openFileIds}
                      activeFileId={activeFileId}
                      dirtyFileIds={dirtyFileIds}
                      settings={settings}
                      diagnostics={diagnostics}
                      jumpTarget={jumpTarget}
                      pendingInsert={pendingInsert}
                      onSelectTab={handleSelectFile}
                      onCloseTab={handleCloseTab}
                      onChangeContent={handleChangeFileContent}
                      onCursorChange={setCursor}
                      onSaveFile={() => saveAllNow(true)}
                      onFormatFile={handleFormatActive}
                      onToggleWrap={() => updateSettings({ wordWrap: !settings.wordWrap })}
                      onCreateFile={() => promptCreateFile('')}
                    />
                  </div>
                )}

                {/* Split Pane Handle */}
                {mode === 'split' && (
                  <div
                    onMouseDown={(e) => {
                      const container = e.currentTarget.parentElement;
                      const width = container?.clientWidth || 1000;
                      startResize(e, 'x', settings.splitRatio, (pxOrRatio) => {
                        const deltaPx = pxOrRatio - settings.splitRatio;
                        const nextPct = settings.splitRatio + (deltaPx / width) * 100;
                        updateSettings({ splitRatio: Math.max(25, Math.min(78, nextPct)) });
                      });
                    }}
                    className="w-1 shrink-0 cursor-col-resize border-x ff-border-subtle hover:bg-blue-500/40 transition-colors"
                  />
                )}

                {/* Live Preview Pane */}
                {(mode === 'preview' || mode === 'split') && (
                  <div className="flex-1 min-w-0 min-h-0">
                    <LivePreview
                      project={activeProject}
                      assets={assets}
                      autoRefresh={settings.previewAutoRefresh}
                      refreshNonce={previewRefreshNonce}
                      onToggleAutoRefresh={() =>
                        updateSettings({ previewAutoRefresh: !settings.previewAutoRefresh })
                      }
                      onManualRefresh={() => notify('Preview refreshed.')}
                      onConsoleEntry={(entry) =>
                        setConsoleEntries((prev) => [
                          ...prev.slice(-150),
                          { ...entry, id: createId('con'), timestamp: Date.now() },
                        ])
                      }
                      onRuntimeError={(message, line = 1, col = 1) => {
                        setConsoleEntries((prev) => [
                          ...prev.slice(-150),
                          { id: createId('con'), level: 'error', message, timestamp: Date.now(), source: 'preview' },
                        ]);
                        setRuntimeDiagnostics([
                          {
                            id: createId('rt'),
                            filePath: activeProject.entryFile,
                            line,
                            column: col,
                            severity: 'error',
                            source: 'runtime',
                            message,
                            explanation: 'An exception occurred while running your project inside the sandboxed preview.',
                            suggestion: 'Inspect the reported line and check browser Console for stack context.',
                          },
                        ]);
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Bottom Panel Resize + Terminal */}
              {settings.showBottomPanel && (
                <>
                  <div
                    onMouseDown={(e) =>
                      startResize(
                        e,
                        'y',
                        settings.bottomPanelHeight,
                        (n) => updateSettings({ bottomPanelHeight: Math.max(120, Math.min(480, n)) }),
                        true
                      )
                    }
                    className="h-1 shrink-0 cursor-row-resize hover:bg-blue-500/40 transition-colors"
                  />
                  <div style={{ height: `${settings.bottomPanelHeight}px` }} className="shrink-0 min-h-0">
                    <TerminalPanel
                      project={activeProject}
                      activeTab={bottomTab}
                      consoleEntries={consoleEntries}
                      outputLines={outputLines}
                      diagnostics={diagnostics}
                      checklist={checklist}
                      fontSize={settings.terminalFontSize}
                      onTabChange={setBottomTab}
                      onClearConsole={() => setConsoleEntries([])}
                      onClearOutput={() => setOutputLines([])}
                      onJumpToDiagnostic={handleJumpToDiagnostic}
                      onToggleChecklist={(id) =>
                        setChecklist((prev) => prev.map((i) => (i.id === id ? { ...i, passed: !i.passed } : i)))
                      }
                      onAddChecklist={(label) =>
                        setChecklist((prev) => [...prev, { id: createId('chk'), label, passed: false }])
                      }
                      onClosePanel={() => updateSettings({ showBottomPanel: false })}
                      onRunCommandAction={(action) => {
                        switch (action.type) {
                          case 'createFile':
                            return createFileDirect(action.path || '');
                          case 'createDir':
                            return createFolderDirect(action.path || '');
                          case 'deleteFile': {
                            const f = activeProject.files.find(
                              (x) => normalizePath(x.path) === normalizePath(action.path || '')
                            );
                            if (!f) return `Error: path not found: ${action.path}`;
                            handleDeleteItems([f]);
                            return `Confirmation opened for ${f.path}`;
                          }
                          case 'formatAll': {
                            let count = 0;
                            mutateProject(
                              activeProject.id,
                              (p) => ({
                                ...p,
                                updatedAt: Date.now(),
                                files: p.files.map((f) => {
                                  if (f.isDirectory) return f;
                                  const res = formatCode(f.content, f.language, settings.tabSize);
                                  if (res.changed && !res.error) {
                                    count++;
                                    return { ...f, content: res.formatted, updatedAt: Date.now() };
                                  }
                                  return f;
                                }),
                              }),
                              true
                            );
                            return `Formatted ${count} file(s).`;
                          }
                          case 'runPreview':
                            handleRunPreview();
                            return activeProject.runtimeMode === 'external'
                              ? `Notice: ${activeProject.framework} requires an external runtime.`
                              : 'Preview reloaded.';
                          case 'snapshot':
                            handleCreateSnapshot(
                              action.name || `CLI Snapshot ${snapshots.length + 1}`
                            );
                            return 'Snapshot saved to local history.';
                          case 'exportZip':
                            void exportProjectZip(activeProject, assets);
                            return `Downloading ${activeProject.name}.zip`;
                        }
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Right Inspector Panel */}
            {settings.showRightPanel && mode !== 'preview' && (
              <>
                <div
                  onMouseDown={(e) =>
                    startResize(
                      e,
                      'x',
                      settings.rightPanelWidth,
                      (n) => updateSettings({ rightPanelWidth: Math.max(210, Math.min(400, n)) }),
                      true
                    )
                  }
                  className="hidden xl:block w-1 shrink-0 cursor-col-resize hover:bg-blue-500/40 transition-colors"
                />
                <div
                  style={{ width: `${settings.rightPanelWidth}px` }}
                  className="hidden xl:flex shrink-0 flex-col border-l ff-border min-h-0 overflow-hidden"
                >
                  <RightInspector
                    activeFile={activeFile}
                    allFiles={activeProject.files}
                    diagnostics={diagnostics}
                    showOutline={extEnabled('markdown-outline')}
                    showSnippets={extEnabled('snippet-pack')}
                    showColorHints={extEnabled('color-hints')}
                    onJumpToLine={handleJumpToLine}
                    onInsertSnippet={(code) => {
                      setPendingInsert({ text: code, nonce: Date.now() });
                      notify('Inserted snippet into editor.');
                    }}
                    onNotify={notify}
                  />
                </div>
              </>
            )}
          </>
        )}
      </div>

      <StatusBar
        project={activeProject}
        activeFile={activeFile}
        cursor={cursor}
        diagnostics={diagnostics}
        settings={settings}
        dirtyCount={dirtyFileIds.size}
        lastSavedAt={lastSavedAt}
        wordCountEnabled={extEnabled('word-count')}
        onOpenProblems={() => {
          updateSettings({ showBottomPanel: true });
          setBottomTab('problems');
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Modals */}
      <ProjectManager
        open={projectsModalOpen}
        projects={projects}
        activeProjectId={activeProject.id}
        folders={folders}
        templates={allTemplates}
        onClose={() => setProjectsModalOpen(false)}
        onOpenProject={handleOpenProject}
        onCreateFromTemplate={(tpl, name, folderId) => {
          const proj = instantiateTemplate(tpl, name, folderId);
          setProjects((prev) => [proj, ...prev]);
          void db.saveProject(proj);
          setActiveProjectId(proj.id);
          const entry = proj.files.find((f) => !f.isDirectory && f.path === proj.entryFile);
          setOpenFileIds(entry ? [entry.id] : []);
          setActiveFileId(entry?.id ?? null);
          notify(`Created project "${proj.name}".`);
        }}
        onRenameProject={(proj) => {
          setModal({
            open: true,
            title: 'Rename Project',
            description: `Enter a new name for "${proj.name}".`,
            confirmLabel: 'Rename',
            inputLabel: 'Project name',
            inputDefault: proj.name,
            onConfirm: (val) => {
              setModal(null);
              if (!val) return;
              mutateProject(proj.id, (p) => ({ ...p, name: val, updatedAt: Date.now() }), true);
            },
          });
        }}
        onDuplicateProject={(proj) => {
          const now = Date.now();
          const copy: Project = {
            ...proj,
            id: createId('proj'),
            name: `${proj.name} Copy`,
            createdAt: now,
            updatedAt: now,
            lastOpenedAt: now,
            files: proj.files.map((f) => ({ ...f, id: createId(f.isDirectory ? 'dir' : 'file') })),
          };
          setProjects((prev) => [copy, ...prev]);
          void db.saveProject(copy);
          notify(`Duplicated "${proj.name}".`);
        }}
        onDeleteProject={(proj) => {
          if (projects.length <= 1) {
            notify('Create another project before deleting the last remaining project.');
            return;
          }
          setModal({
            open: true,
            title: `Delete "${proj.name}"?`,
            description: 'This permanently removes the project and its files from local browser storage.',
            confirmLabel: 'Delete Project',
            danger: true,
            onConfirm: () => {
              setModal(null);
              const remaining = projects.filter((p) => p.id !== proj.id);
              setProjects(remaining);
              void db.deleteProject(proj.id);
              if (activeProject.id === proj.id && remaining[0]) {
                setActiveProjectId(remaining[0].id);
              }
              notify(`Deleted project "${proj.name}".`);
            },
          });
        }}
        onToggleFavorite={(id) =>
          mutateProject(id, (p) => ({ ...p, favorite: !p.favorite }), true)
        }
        onToggleArchive={(id) =>
          mutateProject(id, (p) => ({ ...p, archived: !p.archived }), true)
        }
        onExportZip={(proj) => {
          void exportProjectZip(proj, assets);
          notify(`Exported ${proj.name}.zip`);
        }}
        onImportZip={handleImportZipFile}
        onCreateFolder={(name) => {
          const folder: ProjectFolder = { id: createId('fld'), name, createdAt: Date.now() };
          setFolders((prev) => [...prev, folder]);
          void db.saveFolder(folder);
        }}
        onMoveToFolder={(projectId, folderId) =>
          mutateProject(projectId, (p) => ({ ...p, folderId }), true)
        }
        onSaveAsTemplate={(proj) => {
          const tpl: ProjectTemplate = {
            id: createId('tpl'),
            name: `${proj.name} Template`,
            description: proj.description || 'Custom user template saved from workspace.',
            language: proj.language,
            framework: proj.framework,
            runtimeMode: proj.runtimeMode,
            runtimeNote: proj.runtimeNote,
            entryFile: proj.entryFile,
            isCustom: true,
            files: proj.files.map((f) => ({
              path: f.path,
              content: f.content,
              isDirectory: f.isDirectory,
              protected: f.protected,
            })),
          };
          setCustomTemplates((prev) => [tpl, ...prev]);
          void db.saveCustomTemplate(tpl);
          notify(`Saved "${tpl.name}" to templates.`);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={updateSettings}
        onResetLayout={() => {
          updateSettings({
            sidebarWidth: DEFAULT_SETTINGS.sidebarWidth,
            bottomPanelHeight: DEFAULT_SETTINGS.bottomPanelHeight,
            rightPanelWidth: DEFAULT_SETTINGS.rightPanelWidth,
            splitRatio: DEFAULT_SETTINGS.splitRatio,
            showExplorer: true,
            showBottomPanel: true,
            showRightPanel: true,
          });
          notify('Panel layout reset to defaults.');
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {modal && (
        <ConfirmModal
          open={modal.open}
          title={modal.title}
          description={modal.description}
          confirmLabel={modal.confirmLabel}
          danger={modal.danger}
          inputLabel={modal.inputLabel}
          inputDefault={modal.inputDefault}
          inputPlaceholder={modal.inputPlaceholder}
          onConfirm={modal.onConfirm}
          onCancel={() => setModal(null)}
        />
      )}

      {/* File Properties modal */}
      {propertiesFile && (
        <ConfirmModal
          open
          title="File Properties"
          description={`${propertiesFile.path} · ${getLanguageLabel(propertiesFile.language)} · ${formatBytes(
            new Blob([propertiesFile.content]).size
          )} · ${propertiesFile.content.split('\n').length} lines · Created ${formatDate(
            propertiesFile.createdAt
          )} · Updated ${formatDate(propertiesFile.updatedAt)}`}
          confirmLabel="Close"
          cancelLabel="Dismiss"
          onConfirm={() => setPropertiesFile(null)}
          onCancel={() => setPropertiesFile(null)}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-9 right-4 z-50 rounded-lg border ff-border ff-surface-elevated px-3.5 py-2 text-xs ff-text shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
