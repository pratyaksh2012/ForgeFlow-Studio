import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Image as ImageIcon,
  Music,
  Pencil,
  Search,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type { AssetItem, AssetKind } from '../types/ide';
import { createId, formatBytes } from '../utils/id';
import { downloadDataUrl } from '../utils/zip';

interface AssetManagerProps {
  projectId: string;
  assets: AssetItem[];
  onAddAssets: (items: AssetItem[]) => void;
  onRenameAsset: (asset: AssetItem) => void;
  onDeleteAsset: (asset: AssetItem) => void;
  onCopyPath: (path: string) => void;
}

function classifyAsset(mime: string, name: string): AssetKind {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'svg' || ext === 'ico') return 'icon';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) return 'audio';
  if (mime.includes('font') || ['woff', 'woff2', 'ttf', 'otf'].includes(ext)) return 'font';
  return 'other';
}

export const AssetManager: React.FC<AssetManagerProps> = ({
  projectId,
  assets,
  onAddAssets,
  onRenameAsset,
  onDeleteAsset,
  onCopyPath,
}) => {
  const [query, setQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetFolder, setTargetFolder] = useState('images');
  const inputRef = useRef<HTMLInputElement>(null);

  const projectAssets = useMemo(
    () => assets.filter((a) => a.projectId === projectId),
    [assets, projectId]
  );

  const folders = useMemo(
    () => Array.from(new Set(['images', 'icons', 'fonts', 'audio', ...projectAssets.map((a) => a.folder).filter(Boolean)])),
    [projectAssets]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projectAssets.filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.folder.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projectAssets, query, folderFilter]);

  const selected = filtered.find((a) => a.id === selectedId) ?? projectAssets.find((a) => a.id === selectedId) ?? null;

  const handleFiles = async (fileList: FileList) => {
    const created: AssetItem[] = [];
    for (const file of Array.from(fileList)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      const kind = classifyAsset(file.type, file.name);
      let width: number | undefined;
      let height: number | undefined;
      if (kind === 'image' || kind === 'icon') {
        const dims = await new Promise<{ w: number; h: number } | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => resolve(null);
          img.src = dataUrl;
        });
        if (dims) {
          width = dims.w;
          height = dims.h;
        }
      }
      created.push({
        id: createId('asset'),
        projectId,
        name: file.name,
        folder: targetFolder,
        kind,
        mimeType: file.type || 'application/octet-stream',
        dataUrl,
        size: file.size,
        width,
        height,
        createdAt: Date.now(),
      });
    }
    if (created.length > 0) onAddAssets(created);
  };

  return (
    <div className="flex h-full min-h-0 flex-col ff-surface">
      <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border-subtle px-3">
        <span className="text-[11px] font-semibold ff-text-muted">Assets ({projectAssets.length})</span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-blue-500"
        >
          <Upload className="h-3 w-3" /> Upload
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,audio/*,.woff,.woff2,.ttf,.otf,.svg,.ico"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      <div className="p-2.5 space-y-2 border-b ff-border-subtle">
        <div className="flex items-center gap-1.5 rounded-md border ff-border ff-bg px-2 py-1">
          <Search className="h-3 w-3 ff-text-subtle shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets..."
            className="w-full bg-transparent text-xs ff-text focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="flex-1 rounded border ff-border ff-bg px-2 py-1 ff-text"
          >
            <option value="all">All folders</option>
            {folders.map((f) => (
              <option key={f} value={f}>{f}/</option>
            ))}
          </select>
          <select
            value={targetFolder}
            onChange={(e) => setTargetFolder(e.target.value)}
            title="Upload destination folder"
            className="rounded border ff-border ff-bg px-1.5 py-1 ff-text-subtle"
          >
            {folders.map((f) => (
              <option key={f} value={f}>to {f}/</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs ff-text-subtle">
            No assets found. Upload images, icons, fonts, or audio.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map((asset) => {
              const isSel = selected?.id === asset.id;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedId(asset.id)}
                  className={`flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                    isSel ? 'border-blue-500 ring-1 ring-blue-500/40' : 'ff-border-subtle ff-bg hover:border-slate-500'
                  }`}
                >
                  <div className="flex h-20 w-full items-center justify-center ff-surface-alt overflow-hidden">
                    {asset.kind === 'image' || asset.kind === 'icon' ? (
                      <img
                        src={asset.dataUrl}
                        alt={asset.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : asset.kind === 'audio' ? (
                      <Music className="h-6 w-6 text-cyan-400" />
                    ) : asset.kind === 'font' ? (
                      <Type className="h-6 w-6 text-violet-400" />
                    ) : (
                      <ImageIcon className="h-6 w-6 ff-text-subtle" />
                    )}
                  </div>
                  <div className="p-1.5">
                    <div className="truncate text-[11px] font-medium ff-text">{asset.name}</div>
                    <div className="text-[10px] ff-text-subtle ff-mono">
                      {formatBytes(asset.size)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Asset Inspector */}
      {selected && (
        <div className="border-t ff-border ff-surface-alt p-2.5 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold ff-text truncate">{selected.name}</span>
            <span className="ff-text-subtle shrink-0">{selected.folder}/</span>
          </div>
          {selected.kind === 'audio' && (
            <audio controls src={selected.dataUrl} className="w-full h-8" />
          )}
          <div className="flex flex-wrap items-center gap-x-2 ff-text-subtle ff-mono text-[10px]">
            <span>{formatBytes(selected.size)}</span>
            {selected.width && selected.height && (
              <span>· {selected.width}×{selected.height}px</span>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => onCopyPath(selected.folder ? `${selected.folder}/${selected.name}` : selected.name)}
              title="Copy path"
              className="flex items-center justify-center gap-1 rounded border ff-border ff-bg py-1 ff-text ff-hover"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => downloadDataUrl(selected.name, selected.dataUrl)}
              title="Export asset"
              className="flex items-center justify-center gap-1 rounded border ff-border ff-bg py-1 ff-text ff-hover"
            >
              <Download className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onRenameAsset(selected)}
              title="Rename"
              className="flex items-center justify-center gap-1 rounded border ff-border ff-bg py-1 ff-text ff-hover"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteAsset(selected)}
              title="Delete"
              className="flex items-center justify-center gap-1 rounded border ff-border ff-bg py-1 text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
