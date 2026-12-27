import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { AssetItem, ConsoleEntry, PreviewViewport, Project } from '../types/ide';
import { bundleProjectPreview } from '../utils/bundlePreview';

interface LivePreviewProps {
  project: Project;
  assets: AssetItem[];
  autoRefresh: boolean;
  refreshNonce: number;
  onToggleAutoRefresh: () => void;
  onManualRefresh: () => void;
  onConsoleEntry: (entry: Omit<ConsoleEntry, 'id' | 'timestamp'>) => void;
  onRuntimeError: (message: string, line?: number, col?: number) => void;
}

export const LivePreview: React.FC<LivePreviewProps> = ({
  project,
  assets,
  autoRefresh,
  refreshNonce,
  onToggleAutoRefresh,
  onManualRefresh,
  onConsoleEntry,
  onRuntimeError,
}) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [fullscreen, setFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [runtimeErr, setRuntimeErr] = useState<string | null>(null);
  const [snapshotHtml, setSnapshotHtml] = useState('');
  const [runnable, setRunnable] = useState(true);
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const [iframeKey, setIframeKey] = useState(0);

  const rebuild = () => {
    setLoading(true);
    setRuntimeErr(null);
    const result = bundleProjectPreview(project, assets);
    setSnapshotHtml(result.html);
    setRunnable(result.runnable);
    setNotice(result.notice);
    setIframeKey((k) => k + 1);
  };

  // Manual trigger
  useEffect(() => {
    rebuild();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshNonce, project.id]);

  // Debounced auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;
    const t = setTimeout(() => {
      rebuild();
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.files, assets, autoRefresh]);

  // Listen for sandboxed iframe console / runtime error messages
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data || data.source !== 'forgeflow-preview') return;
      if (data.type === 'loaded') {
        setLoading(false);
      } else if (data.type === 'console') {
        onConsoleEntry({
          level: data.level || 'log',
          message: String(data.message ?? ''),
          source: 'preview',
        });
      } else if (data.type === 'error') {
        const msg = String(data.message ?? 'Runtime error');
        setRuntimeErr(msg);
        setLoading(false);
        onRuntimeError(msg, data.line, data.column);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onConsoleEntry, onRuntimeError]);

  // Safe Blob URL for "Open in separate tab" without calling window.open
  const blobUrl = useMemo(() => {
    if (!snapshotHtml) return '';
    const blob = new Blob([snapshotHtml], { type: 'text/html;charset=utf-8' });
    return URL.createObjectURL(blob);
  }, [snapshotHtml]);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const widthClass =
    viewport === 'mobile'
      ? 'w-[375px] max-w-full'
      : viewport === 'tablet'
      ? 'w-[768px] max-w-full'
      : 'w-full';

  const content = (
    <div className="flex h-full min-h-0 flex-col ff-bg">
      {/* Toolbar */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-1.5 border-b ff-border ff-surface px-2 overflow-x-auto min-w-0">
        <div className="flex items-center gap-1 min-w-0 shrink">
          <button
            type="button"
            onClick={() => {
              rebuild();
              onManualRefresh();
            }}
            title="Reload preview"
            className="rounded p-1.5 ff-text-muted hover:ff-text ff-hover transition-colors shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <span className="truncate max-w-[110px] rounded ff-surface-alt px-1.5 py-0.5 text-[11px] ff-mono ff-text-subtle">
            {project.entryFile}
          </span>
          <button
            type="button"
            onClick={onToggleAutoRefresh}
            className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              autoRefresh
                ? 'ff-accent-soft ff-accent-text'
                : 'ff-text-subtle hover:ff-text ff-hover'
            }`}
            title="Toggle live auto-refresh"
          >
            {autoRefresh ? 'Auto' : 'Manual'}
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <div className="flex items-center rounded-md ff-surface-alt p-0.5 border ff-border-subtle">
            {(
              [
                { id: 'desktop', Icon: Monitor, title: 'Desktop view' },
                { id: 'tablet', Icon: Tablet, title: 'Tablet view (768px)' },
                { id: 'mobile', Icon: Smartphone, title: 'Mobile view (375px)' },
              ] as const
            ).map(({ id, Icon, title }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewport(id)}
                title={title}
                className={`rounded p-1 transition-colors ${
                  viewport === id ? 'ff-surface-elevated ff-text shadow-sm' : 'ff-text-subtle hover:ff-text'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {blobUrl && runnable && (
            <a
              href={blobUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open preview in new tab"
              className="rounded p-1.5 ff-text-muted hover:ff-text ff-hover transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
            className="rounded p-1.5 ff-text-muted hover:ff-text ff-hover transition-colors"
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Honest runtime notice for shim/external projects */}
      {notice && (
        <div className="flex items-center gap-2 border-b ff-border-subtle bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{notice}</span>
        </div>
      )}

      {/* Runtime error strip */}
      {runtimeErr && (
        <div className="flex items-center justify-between gap-2 border-b ff-border-subtle bg-red-500/10 px-3 py-1.5 text-xs text-red-600 dark:text-red-300">
          <span className="truncate ff-mono">{runtimeErr}</span>
          <button
            type="button"
            onClick={() => setRuntimeErr(null)}
            className="text-[11px] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Sandboxed Viewport */}
      <div className="relative flex flex-1 min-h-0 justify-center overflow-auto ff-surface-alt p-3">
        {loading && (
          <div className="pointer-events-none absolute right-5 top-5 z-10 flex items-center gap-1.5 rounded-md border ff-border ff-surface-elevated px-2.5 py-1 text-[11px] ff-text-muted shadow-md">
            <Loader2 className="h-3 w-3 animate-spin" />
            Reloading...
          </div>
        )}
        <div
          className={`${widthClass} h-full min-h-[280px] overflow-hidden rounded-lg border ff-border bg-white shadow-sm transition-all duration-200`}
        >
          <iframe
            key={iframeKey}
            title={`Preview: ${project.name}`}
            srcDoc={snapshotHtml}
            sandbox="allow-scripts allow-forms allow-modals"
            className="h-full w-full border-0 bg-white"
            onLoad={() => setLoading(false)}
          />
        </div>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 ff-bg flex flex-col">
        {content}
      </div>
    );
  }

  return content;
};
