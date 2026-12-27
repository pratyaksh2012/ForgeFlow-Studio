import React from 'react';
import { Keyboard, RotateCcw, X } from 'lucide-react';
import type { EditorSettings } from '../types/ide';

interface SettingsModalProps {
  open: boolean;
  settings: EditorSettings;
  onChange: (patch: Partial<EditorSettings>) => void;
  onResetLayout: () => void;
  onClose: () => void;
}

const SHORTCUTS = [
  ['Ctrl/Cmd + S', 'Save active file & project'],
  ['Shift + Alt + F', 'Format active document'],
  ['Ctrl/Cmd + F', 'Find and replace in editor'],
  ['Ctrl/Cmd + D', 'Select next match (multi-cursor)'],
  ['Ctrl/Cmd + B', 'Toggle Explorer sidebar'],
  ['Ctrl/Cmd + J', 'Toggle bottom terminal panel'],
  ['Ctrl/Cmd + Enter', 'Run live preview'],
  ['Ctrl/Cmd + ,', 'Open Workspace Settings'],
  ['Alt + N', 'Create new file'],
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onChange,
  onResetLayout,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border ff-border ff-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b ff-border px-5 py-3.5">
          <h2 className="text-base font-semibold ff-text">Workspace Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-md p-1.5 ff-text-subtle hover:ff-text ff-hover"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          {/* Appearance & Editor */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold ff-text border-b ff-border-subtle pb-1.5">Editor &amp; Theme</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block ff-text-muted mb-1">Color Theme</label>
                <select
                  value={settings.theme}
                  onChange={(e) => onChange({ theme: e.target.value as 'dark' | 'light' })}
                  className="w-full rounded-lg border ff-border ff-bg px-3 py-2 ff-text"
                >
                  <option value="dark">Obsidian Dark</option>
                  <option value="light">Studio Light</option>
                </select>
              </div>
              <div>
                <label className="block ff-text-muted mb-1">Font Family</label>
                <select
                  value={settings.fontFamily}
                  onChange={(e) =>
                    onChange({ fontFamily: e.target.value as EditorSettings['fontFamily'] })
                  }
                  className="w-full rounded-lg border ff-border ff-bg px-3 py-2 ff-text"
                >
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="IBM Plex Mono">IBM Plex Mono</option>
                  <option value="ui-monospace">System Monospace</option>
                </select>
              </div>
              <div>
                <label className="block ff-text-muted mb-1">Editor Font Size ({settings.fontSize}px)</label>
                <input
                  type="range"
                  min={11}
                  max={20}
                  value={settings.fontSize}
                  onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
                  className="w-full accent-blue-500"
                />
              </div>
              <div>
                <label className="block ff-text-muted mb-1">Tab Size</label>
                <select
                  value={settings.tabSize}
                  onChange={(e) => onChange({ tabSize: Number(e.target.value) as 2 | 4 })}
                  className="w-full rounded-lg border ff-border ff-bg px-3 py-2 ff-text"
                >
                  <option value={2}>2 Spaces</option>
                  <option value={4}>4 Spaces</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {(
                [
                  ['lineNumbers', 'Line numbers'],
                  ['wordWrap', 'Word wrap'],
                  ['minimap', 'Minimap'],
                  ['autoSave', 'Auto-save'],
                  ['previewAutoRefresh', 'Auto-refresh preview'],
                  ['notifications', 'Notifications'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 rounded-lg border ff-border-subtle ff-bg px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    onChange={(e) => onChange({ [key]: e.target.checked })}
                    className="accent-blue-500"
                  />
                  <span className="ff-text">{label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Auto-save & Terminal */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block ff-text-muted mb-1">Auto-save Delay ({settings.autoSaveDelay}ms)</label>
              <input
                type="range"
                min={400}
                max={4000}
                step={200}
                value={settings.autoSaveDelay}
                onChange={(e) => onChange({ autoSaveDelay: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
            <div>
              <label className="block ff-text-muted mb-1">Terminal Font Size ({settings.terminalFontSize}px)</label>
              <input
                type="range"
                min={10}
                max={16}
                value={settings.terminalFontSize}
                onChange={(e) => onChange({ terminalFontSize: Number(e.target.value) })}
                className="w-full accent-blue-500"
              />
            </div>
          </section>

          {/* Panel layout */}
          <section className="flex items-center justify-between rounded-lg border ff-border-subtle ff-bg px-4 py-3">
            <div>
              <div className="font-medium ff-text">Panel Layout</div>
              <div className="text-[11px] ff-text-subtle">Restore default sidebar, inspector, split, and terminal dimensions.</div>
            </div>
            <button
              type="button"
              onClick={onResetLayout}
              className="flex items-center gap-1.5 rounded-lg border ff-border px-3 py-1.5 text-xs font-medium ff-text ff-hover"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Layout
            </button>
          </section>

          {/* Keyboard shortcuts */}
          <section>
            <h3 className="flex items-center gap-1.5 text-xs font-semibold ff-text border-b ff-border-subtle pb-1.5 mb-2">
              <Keyboard className="h-3.5 w-3.5" /> Keyboard Shortcuts
            </h3>
            <div className="divide-y ff-border-subtle rounded-lg border ff-border-subtle ff-bg overflow-hidden">
              {SHORTCUTS.map(([keys, desc]) => (
                <div key={keys} className="flex items-center justify-between px-3 py-2">
                  <span className="ff-text-muted">{desc}</span>
                  <kbd className="ff-mono rounded border ff-border ff-surface-alt px-2 py-0.5 text-[10px] ff-text">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
