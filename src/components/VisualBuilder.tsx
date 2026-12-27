import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Code2,
  Columns,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  FormInput,
  GripVertical,
  Heading1,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  MousePointerClick,
  PanelBottom,
  PanelTop,
  Plus,
  Redo2,
  Smartphone,
  Square,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Box,
} from 'lucide-react';
import type { PreviewViewport, VisualBlock, VisualBlockType } from '../types/ide';
import { createId } from '../utils/id';
import {
  createVisualBlock,
  generateHtmlAndCssFromBlocks,
  INITIAL_VISUAL_BLOCKS,
} from '../utils/visualCodegen';

const PALETTE: Array<{ type: VisualBlockType; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { type: 'navbar', label: 'Navbar', Icon: PanelTop },
  { type: 'section', label: 'Section', Icon: Box },
  { type: 'heading', label: 'Heading', Icon: Heading1 },
  { type: 'paragraph', label: 'Paragraph', Icon: Type },
  { type: 'button', label: 'Button', Icon: MousePointerClick },
  { type: 'image', label: 'Image', Icon: ImageIcon },
  { type: 'card', label: 'Card', Icon: Square },
  { type: 'form', label: 'Form', Icon: FormInput },
  { type: 'container', label: 'Container', Icon: Box },
  { type: 'columns', label: 'Columns', Icon: Columns },
  { type: 'grid', label: 'Grid', Icon: LayoutGrid },
  { type: 'footer', label: 'Footer', Icon: PanelBottom },
];

interface VisualBuilderProps {
  projectName: string;
  onSyncToProject: (html: string, css: string) => void;
  onOpenCodeMode: () => void;
}

export const VisualBuilder: React.FC<VisualBuilderProps> = ({
  projectName,
  onSyncToProject,
  onOpenCodeMode,
}) => {
  const [blocks, setBlocks] = useState<VisualBlock[]>(() => INITIAL_VISUAL_BLOCKS);
  const [past, setPast] = useState<VisualBlock[][]>([]);
  const [future, setFuture] = useState<VisualBlock[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(() => blocks[1]?.id ?? blocks[0]?.id ?? null);
  const [clipboard, setClipboard] = useState<VisualBlock | null>(null);
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [canvasTab, setCanvasTab] = useState<'canvas' | 'code'>('canvas');
  const [leftTab, setLeftTab] = useState<'elements' | 'layers'>('elements');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [syncedMsg, setSyncedMsg] = useState(false);

  const commit = (next: VisualBlock[]) => {
    setPast((p) => [...p.slice(-24), blocks]);
    setFuture([]);
    setBlocks(next);
  };

  const undo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setFuture((f) => [blocks, ...f]);
    setPast((p) => p.slice(0, -1));
    setBlocks(prev);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast((p) => [...p, blocks]);
    setFuture((f) => f.slice(1));
    setBlocks(next);
  };

  const selectedBlock = useMemo(
    () => blocks.find((b) => b.id === selectedId) ?? null,
    [blocks, selectedId]
  );

  const generated = useMemo(
    () => generateHtmlAndCssFromBlocks(blocks, projectName),
    [blocks, projectName]
  );

  const addBlock = (type: VisualBlockType, insertAt?: number) => {
    const blk = createVisualBlock(type);
    const next = [...blocks];
    if (insertAt !== undefined && insertAt >= 0 && insertAt <= next.length) {
      next.splice(insertAt, 0, blk);
    } else {
      next.push(blk);
    }
    commit(next);
    setSelectedId(blk.id);
  };

  const updateBlock = (id: string, patch: Partial<VisualBlock>) => {
    commit(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const updateStyle = (id: string, patch: Partial<VisualBlock['style']>) => {
    commit(
      blocks.map((b) => (b.id === id ? { ...b, style: { ...b.style, ...patch } } : b))
    );
  };

  const moveBlock = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= blocks.length || fromIdx === toIdx) return;
    const next = [...blocks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commit(next);
  };

  const duplicateBlock = (blk: VisualBlock) => {
    const copy: VisualBlock = { ...blk, id: createId('blk'), style: { ...blk.style } };
    const idx = blocks.findIndex((b) => b.id === blk.id);
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    commit(next);
    setSelectedId(copy.id);
  };

  const deleteBlock = (id: string) => {
    commit(blocks.filter((b) => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleSync = () => {
    onSyncToProject(generated.html, generated.css);
    setSyncedMsg(true);
    setTimeout(() => setSyncedMsg(false), 1800);
  };

  const widthClass =
    viewport === 'mobile'
      ? 'w-[375px]'
      : viewport === 'tablet'
      ? 'w-[768px]'
      : 'w-full max-w-[1024px]';

  const renderBlockPreview = (b: VisualBlock) => {
    const s = b.style;
    if (!s.visible) {
      return (
        <div className="p-3 text-center text-xs ff-text-subtle border border-dashed ff-border rounded">
          Hidden layer ({b.label})
        </div>
      );
    }

    const commonStyle: React.CSSProperties = {
      width: s.width,
      height: s.height === 'auto' ? undefined : s.height,
      padding: s.padding,
      margin: s.margin,
      background: s.background,
      color: s.color,
      border: s.border,
      borderRadius: s.borderRadius,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      textAlign: s.textAlign,
      position: s.position,
    };

    switch (b.type) {
      case 'navbar':
        return (
          <header style={commonStyle} className="flex items-center justify-between gap-4">
            <span className="font-bold">{b.content}</span>
            <nav className="flex gap-4 text-xs opacity-75">
              {(b.secondaryContent || 'Home, About, Contact')
                .split(',')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l, i) => (
                  <span key={i}>{l}</span>
                ))}
            </nav>
          </header>
        );
      case 'section':
        return (
          <section style={commonStyle}>
            <h1 className="text-3xl font-bold leading-tight mb-2">{b.content}</h1>
            <p className="opacity-75 max-w-xl mx-auto text-sm">{b.secondaryContent}</p>
          </section>
        );
      case 'heading':
        return <h2 style={commonStyle} className="font-bold leading-tight">{b.content}</h2>;
      case 'paragraph':
        return <p style={commonStyle}>{b.content}</p>;
      case 'button':
        return (
          <div style={{ textAlign: s.textAlign, padding: '8px 0' }}>
            <span style={commonStyle} className="inline-block font-semibold">
              {b.content}
            </span>
          </div>
        );
      case 'image':
        return (
          <img
            src={b.src}
            alt={b.content}
            referrerPolicy="no-referrer"
            style={{ ...commonStyle, display: 'block', objectFit: 'cover' }}
          />
        );
      case 'card':
        return (
          <div style={commonStyle}>
            <h3 className="font-semibold mb-1.5">{b.content}</h3>
            <p className="text-sm opacity-75">{b.secondaryContent}</p>
          </div>
        );
      case 'form':
        return (
          <div style={commonStyle} className="space-y-2.5 max-w-md mx-auto">
            <h3 className="font-semibold">{b.content}</h3>
            <div className="h-9 rounded border border-slate-700 bg-black/30 px-3 flex items-center text-xs opacity-60">
              Your name
            </div>
            <div className="h-9 rounded border border-slate-700 bg-black/30 px-3 flex items-center text-xs opacity-60">
              you@company.com
            </div>
            <div className="inline-block rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
              {b.secondaryContent || 'Submit'}
            </div>
          </div>
        );
      case 'container':
        return <div style={commonStyle}>{b.content}</div>;
      case 'columns': {
        const [lt, ld] = (b.content || 'Left | Info').split('|');
        const [rt, rd] = (b.secondaryContent || 'Right | Info').split('|');
        return (
          <div
            style={{
              ...commonStyle,
              display: 'grid',
              gridTemplateColumns: viewport === 'mobile' && s.responsiveStack ? '1fr' : '1fr 1fr',
              gap: s.gap,
            }}
          >
            <div className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-4">
              <div className="font-semibold text-sm">{lt?.trim()}</div>
              <div className="text-xs opacity-70 mt-1">{ld?.trim()}</div>
            </div>
            <div className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-4">
              <div className="font-semibold text-sm">{rt?.trim()}</div>
              <div className="text-xs opacity-70 mt-1">{rd?.trim()}</div>
            </div>
          </div>
        );
      }
      case 'grid': {
        const items = (b.content || 'One | Detail')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        return (
          <div
            style={{
              ...commonStyle,
              display: 'grid',
              gridTemplateColumns:
                viewport === 'mobile' && s.responsiveStack ? '1fr' : 'repeat(3, minmax(0, 1fr))',
              gap: s.gap,
            }}
          >
            {items.map((line, i) => {
              const [t, d] = line.split('|');
              return (
                <div key={i} className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-4">
                  <div className="font-semibold text-sm">{t?.trim()}</div>
                  <div className="text-xs opacity-70 mt-1">{d?.trim()}</div>
                </div>
              );
            })}
          </div>
        );
      }
      case 'footer':
        return <footer style={commonStyle}>{b.content}</footer>;
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col ff-bg overflow-hidden">
      {/* Builder Toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b ff-border ff-surface px-2.5 overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            title="Undo"
            className="rounded p-1.5 ff-text-muted ff-hover disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            title="Redo"
            className="rounded p-1.5 ff-text-muted ff-hover disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <span className="h-4 w-px ff-border mx-1 bg-[var(--ff-border)]" />
          <div className="flex rounded-md ff-surface-alt p-0.5 border ff-border-subtle">
            <button
              type="button"
              onClick={() => setCanvasTab('canvas')}
              className={`rounded px-2.5 py-0.5 text-xs font-medium ${
                canvasTab === 'canvas' ? 'ff-surface-elevated ff-text shadow-sm' : 'ff-text-subtle'
              }`}
            >
              Canvas
            </button>
            <button
              type="button"
              onClick={() => setCanvasTab('code')}
              className={`flex items-center gap-1 rounded px-2.5 py-0.5 text-xs font-medium ${
                canvasTab === 'code' ? 'ff-surface-elevated ff-text shadow-sm' : 'ff-text-subtle'
              }`}
            >
              <Code2 className="h-3 w-3" /> Generated Code
            </button>
          </div>
        </div>

        <div className="hidden sm:flex items-center rounded-md ff-surface-alt p-0.5 border ff-border-subtle">
          {(
            [
              { id: 'desktop', Icon: Monitor },
              { id: 'tablet', Icon: Tablet },
              { id: 'mobile', Icon: Smartphone },
            ] as const
          ).map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              className={`rounded p-1 ${
                viewport === id ? 'ff-surface-elevated ff-text shadow-sm' : 'ff-text-subtle hover:ff-text'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {clipboard && (
            <button
              type="button"
              onClick={() => {
                const copy: VisualBlock = {
                  ...clipboard,
                  id: createId('blk'),
                  style: { ...clipboard.style },
                };
                commit([...blocks, copy]);
                setSelectedId(copy.id);
              }}
              className="flex items-center gap-1 rounded-md border ff-border px-2.5 py-1 text-xs ff-text-muted ff-hover"
            >
              <ClipboardPaste className="h-3.5 w-3.5" /> Paste
            </button>
          )}
          <button
            type="button"
            onClick={handleSync}
            className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            {syncedMsg ? 'Synced to Project' : 'Sync to Project Code'}
          </button>
        </div>
      </div>

      {/* Main 3-column Studio */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left: Elements / Layers */}
        <aside className="w-44 lg:w-52 shrink-0 border-r ff-border ff-surface flex flex-col min-h-0">
          <div className="flex border-b ff-border-subtle p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setLeftTab('elements')}
              className={`flex-1 rounded py-1 text-[11px] font-medium ${
                leftTab === 'elements' ? 'ff-accent-soft ff-accent-text' : 'ff-text-subtle ff-hover'
              }`}
            >
              Elements
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('layers')}
              className={`flex-1 rounded py-1 text-[11px] font-medium ${
                leftTab === 'layers' ? 'ff-accent-soft ff-accent-text' : 'ff-text-subtle ff-hover'
              }`}
            >
              Layers ({blocks.length})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5">
            {leftTab === 'elements' ? (
              <div className="grid grid-cols-2 gap-1.5">
                {PALETTE.map(({ type, label, Icon }) => (
                  <button
                    key={type}
                    type="button"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/ff-new-block', type)}
                    onClick={() => addBlock(type)}
                    className="flex flex-col items-center gap-1.5 rounded-lg border ff-border-subtle ff-bg p-2.5 text-[11px] ff-text-muted hover:ff-text hover:border-blue-500/60 transition-colors"
                  >
                    <Icon className="h-4 w-4 text-blue-400" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {blocks.map((b, i) => (
                  <div
                    key={b.id}
                    onClick={() => setSelectedId(b.id)}
                    className={`flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-xs cursor-pointer ${
                      b.id === selectedId ? 'ff-accent-soft ff-text font-medium' : 'ff-text-muted ff-hover'
                    }`}
                  >
                    <span className="truncate">{b.label}</span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBlock(i, i - 1);
                        }}
                        className="p-0.5 opacity-60 hover:opacity-100"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveBlock(i, i + 1);
                        }}
                        className="p-0.5 opacity-60 hover:opacity-100"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateStyle(b.id, { visible: !b.style.visible });
                        }}
                        className="p-0.5 opacity-60 hover:opacity-100"
                      >
                        {b.style.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Center Canvas or Code View */}
        <div
          className="flex-1 min-w-0 overflow-auto ff-surface-alt p-5 flex justify-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const newType = e.dataTransfer.getData('text/ff-new-block') as VisualBlockType;
            if (newType) {
              addBlock(newType);
            }
          }}
        >
          {canvasTab === 'canvas' ? (
            <div className={`${widthClass} min-h-[540px] h-fit rounded-xl border ff-border bg-[#090b10] shadow-xl overflow-hidden transition-all duration-200`}>
              {blocks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-28 text-center px-6">
                  <Plus className="h-8 w-8 ff-text-subtle mb-2" />
                  <p className="text-sm ff-text">Canvas is empty</p>
                  <p className="text-xs ff-text-subtle mt-1">
                    Click or drag elements from the left palette to assemble your page.
                  </p>
                </div>
              ) : (
                blocks.map((blk, idx) => {
                  const isSel = blk.id === selectedId;
                  return (
                    <div
                      key={blk.id}
                      draggable
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.stopPropagation();
                        const newType = e.dataTransfer.getData('text/ff-new-block') as VisualBlockType;
                        if (newType) {
                          addBlock(newType, idx);
                        } else if (dragIdx !== null && dragIdx !== idx) {
                          moveBlock(dragIdx, idx);
                        }
                        setDragIdx(null);
                      }}
                      onClick={() => setSelectedId(blk.id)}
                      className={`group relative cursor-pointer transition-all ${
                        isSel ? 'ring-2 ring-inset ring-blue-500 z-10' : 'hover:ring-1 hover:ring-inset hover:ring-blue-400/50'
                      }`}
                    >
                      {isSel && (
                        <div className="absolute right-2 top-2 z-20 flex items-center gap-1 rounded-md border border-blue-500/50 bg-[#0e1118]/95 px-1.5 py-0.5 text-[10px] text-slate-200 shadow-lg">
                          <GripVertical className="h-3 w-3 opacity-70" />
                          <span className="mr-1 font-medium">{blk.label}</span>
                          <button type="button" title="Move up" onClick={(e) => { e.stopPropagation(); moveBlock(idx, idx - 1); }} className="p-0.5 hover:text-blue-400"><ArrowUp className="h-3 w-3" /></button>
                          <button type="button" title="Move down" onClick={(e) => { e.stopPropagation(); moveBlock(idx, idx + 1); }} className="p-0.5 hover:text-blue-400"><ArrowDown className="h-3 w-3" /></button>
                          <button type="button" title="Copy" onClick={(e) => { e.stopPropagation(); setClipboard(blk); }} className="p-0.5 hover:text-blue-400"><Copy className="h-3 w-3" /></button>
                          <button type="button" title="Duplicate" onClick={(e) => { e.stopPropagation(); duplicateBlock(blk); }} className="p-0.5 hover:text-cyan-400"><Plus className="h-3 w-3" /></button>
                          <button type="button" title="Delete" onClick={(e) => { e.stopPropagation(); deleteBlock(blk.id); }} className="p-0.5 hover:text-red-400"><Trash2 className="h-3 w-3" /></button>
                        </div>
                      )}
                      {renderBlockPreview(blk)}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="w-full max-w-4xl space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs ff-text-muted">
                  Live HTML and CSS generated directly from your canvas blocks. Click “Sync to Project Code” to write both files into your workspace.
                </p>
                <button
                  type="button"
                  onClick={onOpenCodeMode}
                  className="text-xs ff-accent-text hover:underline whitespace-nowrap"
                >
                  Open in Code Editor
                </button>
              </div>
              <div className="rounded-lg border ff-border ff-surface overflow-hidden">
                <div className="px-3 py-1.5 border-b ff-border-subtle text-[11px] font-medium ff-text-muted">index.html</div>
                <pre className="p-3 ff-mono text-xs ff-text overflow-x-auto max-h-80 select-text">{generated.html}</pre>
              </div>
              <div className="rounded-lg border ff-border ff-surface overflow-hidden">
                <div className="px-3 py-1.5 border-b ff-border-subtle text-[11px] font-medium ff-text-muted">styles.css</div>
                <pre className="p-3 ff-mono text-xs ff-text overflow-x-auto max-h-80 select-text">{generated.css}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Right: Element Properties Inspector */}
        <aside className="w-52 lg:w-64 shrink-0 border-l ff-border ff-surface flex flex-col min-h-0">
          <div className="flex h-9 shrink-0 items-center justify-between border-b ff-border-subtle px-3">
            <span className="text-[11px] font-semibold ff-text-muted">
              {selectedBlock ? selectedBlock.label : 'Properties'}
            </span>
            {selectedBlock && (
              <button
                type="button"
                onClick={() => updateStyle(selectedBlock.id, { visible: !selectedBlock.style.visible })}
                title="Toggle visibility"
                className="p-1 ff-text-subtle hover:ff-text"
              >
                {selectedBlock.style.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
            {!selectedBlock ? (
              <p className="text-[11px] ff-text-subtle py-6 text-center">
                Select an element on the canvas to edit its content and styles.
              </p>
            ) : (
              <>
                <div>
                  <label className="block text-[10px] font-medium ff-text-subtle mb-1">Primary Content</label>
                  <textarea
                    rows={2}
                    value={selectedBlock.content}
                    onChange={(e) => updateBlock(selectedBlock.id, { content: e.target.value })}
                    className="w-full rounded border ff-border ff-bg px-2 py-1.5 text-xs ff-text"
                  />
                </div>
                {selectedBlock.secondaryContent !== undefined && (
                  <div>
                    <label className="block text-[10px] font-medium ff-text-subtle mb-1">Secondary / Links</label>
                    <input
                      type="text"
                      value={selectedBlock.secondaryContent}
                      onChange={(e) => updateBlock(selectedBlock.id, { secondaryContent: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1.5 text-xs ff-text"
                    />
                  </div>
                )}
                {selectedBlock.type === 'image' && (
                  <div>
                    <label className="block text-[10px] font-medium ff-text-subtle mb-1">Image URL</label>
                    <input
                      type="text"
                      value={selectedBlock.src || ''}
                      onChange={(e) => updateBlock(selectedBlock.id, { src: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1.5 text-xs ff-text ff-mono"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t ff-border-subtle">
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Width</label>
                    <input
                      type="text"
                      value={selectedBlock.style.width}
                      onChange={(e) => updateStyle(selectedBlock.id, { width: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Height</label>
                    <input
                      type="text"
                      value={selectedBlock.style.height}
                      onChange={(e) => updateStyle(selectedBlock.id, { height: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Padding</label>
                    <input
                      type="text"
                      value={selectedBlock.style.padding}
                      onChange={(e) => updateStyle(selectedBlock.id, { padding: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Margin</label>
                    <input
                      type="text"
                      value={selectedBlock.style.margin}
                      onChange={(e) => updateStyle(selectedBlock.id, { margin: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Radius</label>
                    <input
                      type="text"
                      value={selectedBlock.style.borderRadius}
                      onChange={(e) => updateStyle(selectedBlock.id, { borderRadius: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Font Size</label>
                    <input
                      type="text"
                      value={selectedBlock.style.fontSize}
                      onChange={(e) => updateStyle(selectedBlock.id, { fontSize: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t ff-border-subtle">
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Background</label>
                    <input
                      type="text"
                      value={selectedBlock.style.background}
                      onChange={(e) => updateStyle(selectedBlock.id, { background: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Text Color</label>
                    <input
                      type="text"
                      value={selectedBlock.style.color}
                      onChange={(e) => updateStyle(selectedBlock.id, { color: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Border</label>
                    <input
                      type="text"
                      value={selectedBlock.style.border}
                      onChange={(e) => updateStyle(selectedBlock.id, { border: e.target.value })}
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-mono ff-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Alignment</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { v: 'left', Icon: AlignLeft },
                          { v: 'center', Icon: AlignCenter },
                          { v: 'right', Icon: AlignRight },
                        ] as const
                      ).map(({ v, Icon }) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => updateStyle(selectedBlock.id, { textAlign: v })}
                          className={`flex justify-center rounded border py-1 ${
                            selectedBlock.style.textAlign === v
                              ? 'border-blue-500 ff-accent-soft ff-accent-text'
                              : 'ff-border ff-bg ff-text-subtle'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] ff-text-subtle mb-1">Position</label>
                    <select
                      value={selectedBlock.style.position}
                      onChange={(e) =>
                        updateStyle(selectedBlock.id, {
                          position: e.target.value as VisualBlock['style']['position'],
                        })
                      }
                      className="w-full rounded border ff-border ff-bg px-2 py-1 text-[11px] ff-text"
                    >
                      <option value="relative">Relative</option>
                      <option value="static">Static</option>
                      <option value="sticky">Sticky</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] ff-text-muted pt-1">
                    <input
                      type="checkbox"
                      checked={selectedBlock.style.responsiveStack}
                      onChange={(e) => updateStyle(selectedBlock.id, { responsiveStack: e.target.checked })}
                    />
                    Stack columns on mobile
                  </label>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
