import React, { useMemo, useState } from 'react';
import { Check, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import type { ExtensionCategory, ExtensionItem } from '../types/ide';

const CATEGORIES: Array<'All' | ExtensionCategory> = [
  'All',
  'Formatting',
  'Diagnostics',
  'Productivity',
  'Preview',
  'Snippets',
  'Themes',
];

interface ExtensionMarketplaceProps {
  extensions: ExtensionItem[];
  onInstallToggle: (id: string) => void;
  onEnableToggle: (id: string) => void;
  onUpdate: (id: string) => void;
}

export const ExtensionMarketplace: React.FC<ExtensionMarketplaceProps> = ({
  extensions,
  onInstallToggle,
  onEnableToggle,
  onUpdate,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ExtensionCategory>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return extensions.filter((ext) => {
      if (category !== 'All' && ext.category !== category) return false;
      if (
        q &&
        !ext.name.toLowerCase().includes(q) &&
        !ext.description.toLowerCase().includes(q) &&
        !ext.publisher.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [extensions, query, category]);

  const selected = extensions.find((e) => e.id === selectedId) ?? null;

  return (
    <div className="flex h-full min-h-0 flex-col ff-surface">
      <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border-subtle px-3">
        <span className="text-[11px] font-semibold ff-text-muted">Extensions</span>
        <span className="text-[10px] ff-text-subtle">
          {extensions.filter((e) => e.installed).length} installed
        </span>
      </div>

      <div className="p-2.5 space-y-2 border-b ff-border-subtle">
        <div className="flex items-center gap-1.5 rounded-md border ff-border ff-bg px-2 py-1">
          <Search className="h-3 w-3 ff-text-subtle shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search extensions..."
            className="w-full bg-transparent text-xs ff-text focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as typeof category)}
          className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-text"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto divide-y ff-border-subtle">
        {filtered.map((ext) => {
          const hasUpdate = ext.installed && ext.version !== ext.latestVersion;
          return (
            <div
              key={ext.id}
              onClick={() => setSelectedId(selectedId === ext.id ? null : ext.id)}
              className="p-3 cursor-pointer ff-hover transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold ff-text truncate">{ext.name}</div>
                  <div className="text-[10px] ff-text-subtle mt-0.5">
                    {ext.publisher} · v{ext.version} · {ext.category}
                  </div>
                </div>
                {ext.installed && ext.enabled && (
                  <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                )}
              </div>
              <p className="mt-1.5 text-[11px] ff-text-muted leading-snug">{ext.description}</p>

              <div className="mt-2.5 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                {!ext.installed ? (
                  <button
                    type="button"
                    onClick={() => onInstallToggle(ext.id)}
                    className="rounded bg-blue-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-blue-500"
                  >
                    Install
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onEnableToggle(ext.id)}
                      className={`rounded border px-2 py-1 text-[10px] font-medium ${
                        ext.enabled
                          ? 'ff-border ff-text ff-bg ff-hover'
                          : 'border-blue-500/50 ff-accent-soft ff-accent-text'
                      }`}
                    >
                      {ext.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onInstallToggle(ext.id)}
                      className="rounded border ff-border px-2 py-1 text-[10px] ff-text-subtle hover:text-red-400"
                    >
                      Uninstall
                    </button>
                    {hasUpdate && (
                      <button
                        type="button"
                        onClick={() => onUpdate(ext.id)}
                        className="flex items-center gap-1 rounded bg-cyan-600 px-2 py-1 text-[10px] font-medium text-white hover:bg-cyan-500"
                      >
                        <RefreshCw className="h-2.5 w-2.5" /> v{ext.latestVersion}
                      </button>
                    )}
                  </>
                )}
              </div>

              {selected?.id === ext.id && (
                <div className="mt-3 rounded-md border ff-border-subtle ff-bg p-2.5 space-y-2 text-[11px]">
                  <p className="ff-text-muted leading-relaxed">{ext.longDescription}</p>
                  <div>
                    <div className="flex items-center gap-1 font-medium ff-text mb-1">
                      <ShieldCheck className="h-3 w-3 text-emerald-500" /> Controlled Permissions
                    </div>
                    <div className="ff-mono text-[10px] ff-text-subtle">
                      {ext.permissions.join(', ')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
