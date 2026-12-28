import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FolderKanban,
  Moon,
  PanelRight,
  Play,
  Sun,
} from 'lucide-react';
import type { EditorSettings, Project, WorkspaceMode } from '../types/ide';

interface TopBarProps {
  project: Project;
  mode: WorkspaceMode;
  settings: EditorSettings;
  zenModeEnabled: boolean;
  onModeChange: (mode: WorkspaceMode) => void;
  onOpenProjects: () => void;
  onRunPreview: () => void;
  onSaveAll: () => void;
  onExportZip: () => void;
  onImportZip: () => void;
  onCreateFile: () => void;
  onFormatActive: () => void;
  onToggleSetting: (key: 'showExplorer' | 'showBottomPanel' | 'showRightPanel' | 'wordWrap' | 'minimap') => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onCreateSnapshot: () => void;
  onToggleZen: () => void;
}

type MenuKey = 'file' | 'edit' | 'view' | 'project' | 'download' | null;

export const TopBar: React.FC<TopBarProps> = ({
  project,
  mode,
  settings,
  zenModeEnabled,
  onModeChange,
  onOpenProjects,
  onRunPreview,
  onSaveAll,
  onExportZip,
  onImportZip,
  onCreateFile,
  onFormatActive,
  onToggleSetting,
  onToggleTheme,
  onOpenSettings,
  onCreateSnapshot,
  onToggleZen,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  const menuItem = (label: string, shortcut: string | undefined, action: () => void) => (
    <button
      key={label}
      type="button"
      onClick={() => {
        setOpenMenu(null);
        action();
      }}
      className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-xs ff-text ff-hover transition-colors"
    >
      <span className="whitespace-nowrap">{label}</span>
      {shortcut && <span className="ff-mono text-[11px] ff-text-subtle">{shortcut}</span>}
    </button>
  );

  const modes: Array<{ id: WorkspaceMode; label: string }> = [
    { id: 'code', label: 'Code' },
    { id: 'split', label: 'Split' },
    { id: 'visual', label: 'Visual' },
    { id: 'preview', label: 'Preview' },
  ];

  return (
    <header
      ref={menuRef}
      className="flex h-11 w-full max-w-full shrink-0 items-center justify-between gap-2 border-b ff-border ff-surface px-2.5 sm:px-3"
    >
      {/* Left: Brand & IDE Menus */}
      <div className="flex items-center gap-2 lg:gap-3 min-w-0 shrink">
        <button
          type="button"
          onClick={onOpenProjects}
          className="flex items-center gap-2 whitespace-nowrap shrink-0 text-sm font-bold tracking-tight ff-text"
          title="Open Project Manager"
        >
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 via-violet-500 to-cyan-400 text-[11px] font-bold text-white"
            aria-hidden="true"
          >
            FF
          </span>
          <span className="hidden sm:inline">FORGEFLOW</span>
        </button>

        <nav className="hidden lg:flex items-center gap-0.5 text-xs ff-text-muted relative shrink-0">
          {(['file', 'edit', 'view', 'project'] as const).map((key) => (
            <div key={key} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === key ? null : key)}
                className={`rounded-md px-2 py-1 capitalize transition-colors whitespace-nowrap shrink-0 ${
                  openMenu === key ? 'ff-accent-soft ff-accent-text' : 'ff-hover'
                }`}
              >
                {key}
              </button>
              {openMenu === key && (
                <div className="absolute left-0 top-full mt-1 w-56 rounded-lg border ff-border ff-surface-elevated py-1.5 shadow-xl z-50">
                  {key === 'file' && (
                    <>
                      {menuItem('New File', 'Alt+N', onCreateFile)}
                      {menuItem('Save All', 'Ctrl+S', onSaveAll)}
                      <div className="my-1 border-t ff-border-subtle" />
                      {menuItem('Import Project ZIP', undefined, onImportZip)}
                      {menuItem('Export Active Project ZIP', undefined, onExportZip)}
                      <a
                        href="./forgeflow-studio.zip"
                        download="forgeflow-studio.zip"
                        onClick={() => setOpenMenu(null)}
                        className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left text-xs ff-text ff-hover transition-colors"
                      >
                        <span className="whitespace-nowrap">Download FORGEFLOW ZIP</span>
                      </a>
                      <div className="my-1 border-t ff-border-subtle" />
                      {menuItem('Workspace Settings', 'Ctrl+,', onOpenSettings)}
                    </>
                  )}
                  {key === 'edit' && (
                    <>
                      {menuItem('Format Active File', 'Shift+Alt+F', onFormatActive)}
                      {menuItem('Toggle Word Wrap', undefined, () => onToggleSetting('wordWrap'))}
                      {menuItem('Toggle Minimap', undefined, () => onToggleSetting('minimap'))}
                    </>
                  )}
                  {key === 'view' && (
                    <>
                      {menuItem('Toggle Explorer', 'Ctrl+B', () => onToggleSetting('showExplorer'))}
                      {menuItem('Toggle Bottom Panel', 'Ctrl+J', () => onToggleSetting('showBottomPanel'))}
                      {menuItem('Toggle Inspector', undefined, () => onToggleSetting('showRightPanel'))}
                      {zenModeEnabled && (
                        <>
                          <div className="my-1 border-t ff-border-subtle" />
                          {menuItem('Toggle Zen Focus', undefined, onToggleZen)}
                        </>
                      )}
                      <div className="my-1 border-t ff-border-subtle" />
                      {menuItem(
                        settings.theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme',
                        undefined,
                        onToggleTheme
                      )}
                    </>
                  )}
                  {key === 'project' && (
                    <>
                      {menuItem('Manage Projects', undefined, onOpenProjects)}
                      {menuItem('Save Checkpoint Snapshot', undefined, onCreateSnapshot)}
                      {menuItem('Run Live Preview', 'Ctrl+Enter', onRunPreview)}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </nav>

        <button
          type="button"
          onClick={onOpenProjects}
          className="hidden xl:flex items-center gap-1.5 truncate max-w-[160px] pl-2 border-l ff-border text-xs ff-text-muted hover:ff-text transition-colors min-w-0"
          title={`Switch project (${project.name})`}
        >
          <FolderKanban className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium">{project.name}</span>
          <ChevronDown className="h-3 w-3 shrink-0" />
        </button>
      </div>

      {/* Center: Mode Switcher */}
      <div className="flex items-center gap-0.5 rounded-lg ff-surface-alt p-0.5 border ff-border-subtle shrink-0">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onModeChange(m.id)}
            className={`rounded-md px-2 sm:px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === m.id
                ? 'ff-surface-elevated ff-text shadow-sm'
                : 'ff-text-subtle hover:ff-text'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Right: Inspector toggle, Theme, Download ZIP, Run */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onToggleSetting('showRightPanel')}
          title={settings.showRightPanel ? 'Hide Inspector' : 'Show Inspector'}
          aria-label="Toggle Inspector"
          className={`hidden xl:flex rounded-md p-1.5 transition-colors ${
            settings.showRightPanel ? 'ff-accent-soft ff-accent-text' : 'ff-text-muted ff-hover'
          }`}
        >
          <PanelRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle theme"
          className="rounded-md p-1.5 ff-text-muted ff-hover transition-colors"
        >
          {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Visible one-click Download ZIP menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'download' ? null : 'download')}
            className="flex items-center gap-1.5 rounded-md border ff-border ff-surface-alt px-2.5 py-1.5 text-xs font-medium ff-text hover:ff-hover transition-colors whitespace-nowrap shrink-0"
            title="Download ZIP"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">ZIP</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
          </button>
          {openMenu === 'download' && (
            <div className="absolute right-0 top-full mt-1 w-64 rounded-lg border ff-border ff-surface-elevated py-1.5 shadow-xl z-50">
              <a
                href="./forgeflow-github-pages.zip"
                download="forgeflow-github-pages.zip"
                onClick={() => setOpenMenu(null)}
                className="flex w-full flex-col gap-0.5 px-3 py-2 text-left ff-hover transition-colors"
              >
                <span className="text-xs font-semibold text-emerald-500 dark:text-emerald-400">
                  GitHub-Ready Site (.zip)
                </span>
                <span className="text-[10px] ff-text-subtle">
                  Pre-built — upload to any repo root, zero setup
                </span>
              </a>
              <div className="my-1 border-t ff-border-subtle" />
              <a
                href="./forgeflow-studio.zip"
                download="forgeflow-studio.zip"
                onClick={() => setOpenMenu(null)}
                className="flex w-full flex-col gap-0.5 px-3 py-2 text-left ff-hover transition-colors"
              >
                <span className="text-xs font-medium ff-text">Full Source Code (.zip)</span>
                <span className="text-[10px] ff-text-subtle">Includes src/, docs/, and GitHub workflow</span>
              </a>
              <div className="my-1 border-t ff-border-subtle" />
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  onExportZip();
                }}
                className="flex w-full flex-col gap-0.5 px-3 py-2 text-left ff-hover transition-colors"
              >
                <span className="text-xs font-medium ff-text">Export Active Project (.zip)</span>
                <span className="text-[10px] ff-text-subtle truncate">{project.name}</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onRunPreview}
          className="flex items-center gap-1.5 rounded-md bg-blue-600 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5 fill-current shrink-0" />
          <span className="hidden sm:inline">Run</span>
        </button>
      </div>
    </header>
  );
};
