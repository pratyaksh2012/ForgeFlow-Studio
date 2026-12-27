import React from 'react';
import { AlertCircle, AlertTriangle, Check, Save } from 'lucide-react';
import type { Diagnostic, EditorSettings, Project, ProjectFile } from '../types/ide';
import { getLanguageLabel } from '../utils/fileIcons';
import { formatBytes } from '../utils/id';

interface StatusBarProps {
  project: Project;
  activeFile: ProjectFile | undefined;
  cursor: { line: number; col: number };
  diagnostics: Diagnostic[];
  settings: EditorSettings;
  dirtyCount: number;
  lastSavedAt: number | null;
  wordCountEnabled: boolean;
  onOpenProblems: () => void;
  onOpenSettings: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  project,
  activeFile,
  cursor,
  diagnostics,
  settings,
  dirtyCount,
  lastSavedAt,
  wordCountEnabled,
  onOpenProblems,
  onOpenSettings,
}) => {
  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  const words = activeFile
    ? activeFile.content.trim().split(/\s+/).filter(Boolean).length
    : 0;
  const bytes = activeFile ? new Blob([activeFile.content]).size : 0;

  return (
    <footer className="flex h-6 shrink-0 items-center justify-between gap-4 border-t ff-border ff-surface px-3 text-[11px] ff-text-muted ff-mono select-none overflow-hidden">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenProblems}
          className="flex items-center gap-2 hover:ff-text transition-colors whitespace-nowrap"
          title="View Problems panel"
        >
          <span className={`flex items-center gap-1 ${errorCount > 0 ? 'text-red-500 dark:text-red-400' : ''}`}>
            <AlertCircle className="h-3 w-3" />
            {errorCount}
          </span>
          <span className={`flex items-center gap-1 ${warningCount > 0 ? 'text-amber-500 dark:text-amber-400' : ''}`}>
            <AlertTriangle className="h-3 w-3" />
            {warningCount}
          </span>
        </button>

        <span aria-hidden="true" className="ff-text-subtle">·</span>

        <span className="flex items-center gap-1 truncate">
          {dirtyCount > 0 ? (
            <>
              <Save className="h-3 w-3 text-amber-500 shrink-0" />
              <span>{dirtyCount} unsaved</span>
            </>
          ) : (
            <>
              <Check className="h-3 w-3 text-emerald-500 shrink-0" />
              <span>{lastSavedAt ? 'Saved locally' : 'Local workspace'}</span>
            </>
          )}
        </span>

        <span aria-hidden="true" className="hidden sm:inline ff-text-subtle">·</span>
        <span className="hidden sm:inline truncate ff-text-subtle">
          {project.runtimeMode === 'browser'
            ? 'Browser sandbox'
            : project.runtimeMode === 'browser-shim'
            ? 'Browser shim'
            : 'External runtime'}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeFile && wordCountEnabled && (
          <>
            <span className="hidden md:inline whitespace-nowrap">
              {words} words · {formatBytes(bytes)}
            </span>
            <span aria-hidden="true" className="hidden md:inline ff-text-subtle">·</span>
          </>
        )}

        {activeFile && (
          <>
            <span className="whitespace-nowrap">
              Ln {cursor.line}, Col {cursor.col}
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden sm:inline hover:ff-text transition-colors whitespace-nowrap"
            >
              Spaces: {settings.tabSize}
            </button>
            <span className="hidden md:inline whitespace-nowrap">UTF-8</span>
            <span className="whitespace-nowrap text-cyan-600 dark:text-cyan-400">
              {getLanguageLabel(activeFile.language)}
            </span>
          </>
        )}
      </div>
    </footer>
  );
};
