import React, { useEffect, useMemo, useState } from 'react';
import {
  X, MousePointerClick, Code2, Sliders, Play, Save, Sparkles, Plus,
  Maximize2, Minimize2, RefreshCw, Trash2, Eye, EyeOff, CheckCircle2,
  AlertCircle, Layers, FileCode2, Palette, Braces, Wand2, Download,
  Type, Link2, Square, Image as ImageIcon, RotateCcw,
} from 'lucide-react';
import ProCodeEditor from './ProCodeEditor';
import {
  ANIMATION_PRESETS,
  buildVisualEditorCss,
  createCustomBlock,
  createLiveScript,
  normalizeVisualState,
  sanitizeSelector,
} from '../../utils/visualEditor';
import { serializeElementToJsx } from '../../utils/codeIntelligence';
import { enhanceElementText } from '../../utils/seoEnhancer';

const CODE_SUBTABS = [
  { id: 'jsx', label: 'Element JSX & Tailwind', icon: FileCode2 },
  { id: 'script', label: 'JS / React / jQuery', icon: Code2 },
  { id: 'css', label: 'CSS & Keyframes', icon: Palette },
  { id: 'full', label: 'Full Page / JSON', icon: Braces },
];

export default function InViewVisualDock({
  ve,
  onChangeVe,
  onUndo,
  canUndo,
  onSave,
  saving,
  isAdmin,
  pathname,
  brandName,
  initialMode = 'visual', // 'visual' | 'code'
  pickMode,
  onTogglePickMode,
  selectedEl,
  onSelectSelector,
  onReplayAnim,
  onRunScript,
  onClose,
}) {
  const [mainTab, setMainTab] = useState(initialMode === 'code' ? 'code' : 'visual');
  const [codeTab, setCodeTab] = useState(initialMode === 'code' ? 'jsx' : 'script');
  const [expanded, setExpanded] = useState(initialMode === 'code');
  const [selectedScriptId, setSelectedScriptId] = useState(() => ve.scripts[0]?.id || '');
  const [scriptOutput, setScriptOutput] = useState(null);
  const [inspectScope, setInspectScope] = useState('selected'); // 'selected' | 'page'
  const [cssViewMode, setCssViewMode] = useState('custom'); // 'custom' | 'compiled'
  const [fullViewMode, setFullViewMode] = useState('page-jsx'); // 'page-jsx' | 'json'
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [jsxVersion, setJsxVersion] = useState(0);

  const activeSelector = selectedEl?.selector || '';
  const activeOverride = activeSelector ? (ve.overrides[activeSelector] || {}) : {};
  const activeScript = useMemo(
    () => ve.scripts.find((s) => s.id === selectedScriptId) || ve.scripts[0] || null,
    [ve.scripts, selectedScriptId],
  );

  // Sync JSON draft when opening JSON sub-tab
  useEffect(() => {
    if (codeTab === 'full' && fullViewMode === 'json') {
      setJsonDraft(JSON.stringify(ve, null, 2));
      setJsonError('');
    }
  }, [codeTab, fullViewMode, ve]);

  // Refresh live DOM JSX snapshot whenever selection, route, or edits change
  const liveElementJsx = useMemo(() => {
    void jsxVersion;
    if (typeof document === 'undefined') return '';
    let node = null;
    if (inspectScope === 'selected' && activeSelector) {
      try {
        node = document.querySelector(sanitizeSelector(activeSelector));
      } catch {
        node = null;
      }
    }
    if (!node) {
      node = document.querySelector('#main-content') || document.querySelector('main') || document.body;
    }
    return serializeElementToJsx(node, {
      maxDepth: inspectScope === 'page' ? 6 : 5,
      maxNodes: inspectScope === 'page' ? 140 : 75,
    });
  }, [activeSelector, inspectScope, pathname, jsxVersion, ve]);

  const fullPageJsx = useMemo(() => {
    void jsxVersion;
    if (typeof document === 'undefined') return '';
    const root = document.querySelector('#main-content') || document.querySelector('main') || document.body;
    return `// Live Storefront View: ${pathname}\n// Exported React + Tailwind JSX Snapshot\nexport default function StorefrontView() {\n  return (\n${serializeElementToJsx(root, { maxDepth: 6, maxNodes: 160 })
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n')}\n  );\n}`;
  }, [pathname, jsxVersion, ve]);

  const compiledCss = useMemo(() => buildVisualEditorCss(ve, pathname), [ve, pathname]);

  const updateOverride = (patch) => {
    if (!activeSelector) return;
    onChangeVe((prev) => ({
      ...prev,
      overrides: {
        ...prev.overrides,
        [activeSelector]: {
          route: prev.overrides[activeSelector]?.route || pathname || '*',
          ...(prev.overrides[activeSelector] || {}),
          ...patch,
        },
      },
    }));
    window.setTimeout(() => setJsxVersion((v) => v + 1), 60);
  };

  const removeOverride = (sel) => {
    onChangeVe((prev) => {
      const next = { ...prev.overrides };
      delete next[sel];
      return { ...prev, overrides: next };
    });
    window.setTimeout(() => setJsxVersion((v) => v + 1), 60);
  };

  const addQuickBlock = (type) => {
    const block = createCustomBlock(type, activeSelector || '#main-content', 'after');
    block.route = pathname || '*';
    onChangeVe((prev) => ({ ...prev, blocks: [...prev.blocks, block] }));
    window.setTimeout(() => setJsxVersion((v) => v + 1), 80);
  };

  const addNewScript = (engine = 'react') => {
    const script = createLiveScript({
      name: `${engine.toUpperCase()} Live ${ve.scripts.length + 1}`,
      engine,
      selector: activeSelector || 'h1',
      route: pathname || '*',
    });
    onChangeVe((prev) => ({ ...prev, scripts: [...prev.scripts, script] }));
    setSelectedScriptId(script.id);
    setMainTab('code');
    setCodeTab('script');
  };

  const updateScript = (id, patch) => {
    onChangeVe((prev) => ({
      ...prev,
      scripts: prev.scripts.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteScript = (id) => {
    onChangeVe((prev) => ({ ...prev, scripts: prev.scripts.filter((s) => s.id !== id) }));
    if (selectedScriptId === id) setSelectedScriptId('');
  };

  const handleRunLiveScript = async () => {
    if (!activeScript || !onRunScript) return;
    setScriptOutput({ ok: true, output: 'Running on current view…', error: '' });
    const res = await onRunScript(activeScript);
    setScriptOutput(res);
    setJsxVersion((v) => v + 1);
  };

  const handleSeoEnhance = () => {
    if (!activeSelector) return;
    const current = activeOverride.text ?? selectedEl?.text ?? '';
    const role = selectedEl?.tag === 'a' || selectedEl?.tag === 'button'
      ? 'button'
      : /^h[1-3]$/.test(selectedEl?.tag || '')
        ? 'heading'
        : 'paragraph';
    const result = enhanceElementText(current, { role, brand: brandName || 'trend-gr' });
    updateOverride({ text: result.enhanced });
  };

  const applyJsonBundle = () => {
    try {
      const parsed = JSON.parse(jsonDraft);
      const norm = normalizeVisualState(parsed);
      onChangeVe(norm);
      setJsonError('');
    } catch (err) {
      setJsonError(err?.message || 'Invalid JSON syntax');
    }
  };

  const downloadSnapshot = () => {
    const content = fullViewMode === 'json' ? jsonDraft : fullPageJsx;
    const ext = fullViewMode === 'json' ? 'json' : 'jsx';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trendgr-${pathname.replace(/[^\w]+/g, '_') || 'home'}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentClassName = activeOverride.className ?? selectedEl?.className ?? '';

  return (
    <aside
      data-ve-dock="1"
      data-testid="inview-visual-dock"
      aria-label="In-View Visual & Code Editor"
      className={`fixed inset-y-0 end-0 z-[10010] flex flex-col border-s border-slate-700/90 bg-[#0b101b] text-slate-100 shadow-2xl transition-[width] duration-200 ${
        expanded ? 'w-full sm:w-[760px] max-w-[96vw]' : 'w-full sm:w-[440px] max-w-[96vw]'
      }`}
    >
      {/* Top IDE Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#111827] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-600 text-white">
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xs font-bold text-white">Live View Editor &amp; Code IDE</h2>
            <p className="truncate font-mono text-[10.5px] text-slate-400">
              {pathname} · {isAdmin ? 'Admin Live' : 'Preview Draft'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onTogglePickMode(!pickMode)}
            title={pickMode ? 'Switch to normal browsing' : 'Click elements on page to inspect'}
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors whitespace-nowrap ${
              pickMode
                ? 'border-sky-500/70 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pickMode ? 'Pick: ON' : 'Pick'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? 'Compact dock' : 'Expand IDE width'}
            aria-label={expanded ? 'Compact dock' : 'Expand IDE width'}
            className="grid h-7 w-7 place-items-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close Visual Editor"
            aria-label="Close Visual Editor"
            className="grid h-7 w-7 place-items-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:border-rose-500/60 hover:text-rose-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Mode Switcher + Actions */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#0f1624] px-3 py-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-800">
          <button
            type="button"
            onClick={() => setMainTab('visual')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              mainTab === 'visual' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Visual Inspector</span>
          </button>
          <button
            type="button"
            onClick={() => setMainTab('code')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              mainTab === 'code' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Code Editor (IDE)</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo last change"
            aria-label="Undo"
            className="grid h-7 w-7 place-items-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white disabled:opacity-35"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving…' : isAdmin ? 'Publish' : 'Save Draft'}</span>
          </button>
        </div>
      </div>

      {/* Selected Element Selector Strip */}
      <div className="flex items-center gap-2 border-b border-slate-800/90 bg-[#0d1117] px-3 py-2">
        <span className="shrink-0 font-mono text-[10.5px] text-slate-400">Target:</span>
        <input
          type="text"
          value={activeSelector}
          onChange={(e) => onSelectSelector(e.target.value)}
          placeholder="Click any element on the page or enter CSS selector…"
          aria-label="Active CSS selector"
          className="h-7 flex-1 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-[11px] text-sky-300 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setJsxVersion((v) => v + 1)}
          title="Refresh live DOM snapshot"
          aria-label="Refresh live DOM snapshot"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
        {/* ================= VISUAL INSPECTOR TAB ================= */}
        {mainTab === 'visual' && (
          <>
            {!activeSelector ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/60 p-5 text-center">
                <MousePointerClick className="mx-auto mb-2 h-6 w-6 text-sky-400" aria-hidden="true" />
                <p className="text-sm font-semibold text-white">Click any element on this page</p>
                <p className="mt-1 text-xs text-slate-400">
                  Resize by dragging the purple handle, edit text or Tailwind classes live, apply animations, or switch to Code Editor to inspect full JSX, React &amp; CSS.
                </p>
                <button
                  type="button"
                  onClick={() => { setMainTab('code'); setCodeTab('jsx'); }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-primary-500"
                >
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Full Page Code</span>
                </button>
              </div>
            ) : (
              <>
                {/* Text + SEO Enhance */}
                <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold text-slate-200">Text Content</label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleSeoEnhance}
                        className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/30"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" /> SEO Enhance
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOverride({ hidden: !activeOverride.hidden })}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          activeOverride.hidden ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {activeOverride.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        <span>{activeOverride.hidden ? 'Hidden' : 'Visible'}</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={activeOverride.text ?? selectedEl?.text ?? ''}
                    onChange={(e) => updateOverride({ text: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  />

                  {/* Live Tailwind Classes Quick Editor */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold text-slate-300">Tailwind Classes (live)</label>
                      <button
                        type="button"
                        onClick={() => { setMainTab('code'); setCodeTab('jsx'); }}
                        className="text-[11px] font-semibold text-sky-400 hover:underline"
                      >
                        Open with IntelliSense →
                      </button>
                    </div>
                    <input
                      type="text"
                      value={currentClassName}
                      onChange={(e) => updateOverride({ className: e.target.value })}
                      placeholder="e.g. rounded-2xl bg-primary-600 text-white px-6 py-3"
                      className="mt-1 h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 font-mono text-[11px] text-emerald-300 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Size, Typography & Colors */}
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div>
                    <label className="text-[10.5px] text-slate-400">Width</label>
                    <input
                      type="text"
                      value={activeOverride.width || ''}
                      onChange={(e) => updateOverride({ width: e.target.value })}
                      placeholder={selectedEl?.rect ? `${selectedEl.rect.width}px` : 'auto'}
                      className="mt-0.5 h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] text-slate-400">Height</label>
                    <input
                      type="text"
                      value={activeOverride.height || ''}
                      onChange={(e) => updateOverride({ height: e.target.value })}
                      placeholder={selectedEl?.rect ? `${selectedEl.rect.height}px` : 'auto'}
                      className="mt-0.5 h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] text-slate-400">Font Size</label>
                    <input
                      type="text"
                      value={activeOverride.fontSize || ''}
                      onChange={(e) => updateOverride({ fontSize: e.target.value })}
                      placeholder="e.g. 28px"
                      className="mt-0.5 h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] text-slate-400">Border Radius</label>
                    <input
                      type="text"
                      value={activeOverride.borderRadius || ''}
                      onChange={(e) => updateOverride({ borderRadius: e.target.value })}
                      placeholder="e.g. 16px"
                      className="mt-0.5 h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10.5px] text-slate-400">Text Color</label>
                    <div className="mt-0.5 flex gap-1">
                      <input
                        type="color"
                        value={activeOverride.color || '#161124'}
                        onChange={(e) => updateOverride({ color: e.target.value })}
                        className="h-8 w-9 cursor-pointer rounded border border-slate-700 bg-slate-950 p-0.5"
                      />
                      <input
                        type="text"
                        value={activeOverride.color || ''}
                        onChange={(e) => updateOverride({ color: e.target.value })}
                        placeholder="#161124"
                        className="h-8 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 font-mono text-[11px] text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10.5px] text-slate-400">Background</label>
                    <div className="mt-0.5 flex gap-1">
                      <input
                        type="color"
                        value={activeOverride.bgColor || '#ffffff'}
                        onChange={(e) => updateOverride({ bgColor: e.target.value })}
                        className="h-8 w-9 cursor-pointer rounded border border-slate-700 bg-slate-950 p-0.5"
                      />
                      <input
                        type="text"
                        value={activeOverride.bgColor || ''}
                        onChange={(e) => updateOverride({ bgColor: e.target.value })}
                        placeholder="transparent"
                        className="h-8 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 font-mono text-[11px] text-white"
                      />
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10.5px] text-slate-400">Photo URL / Link URL</label>
                    <div className="mt-0.5 grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={activeOverride.imgSrc ?? selectedEl?.imgSrc ?? ''}
                        onChange={(e) => updateOverride({ imgSrc: e.target.value })}
                        placeholder="Photo URL (/uploads/…)"
                        className="h-8 rounded-lg border border-slate-700 bg-slate-950 px-2 text-[11px] text-white"
                      />
                      <input
                        type="text"
                        value={activeOverride.href ?? selectedEl?.href ?? ''}
                        onChange={(e) => updateOverride({ href: e.target.value })}
                        placeholder="Link URL (/offers)"
                        className="h-8 rounded-lg border border-slate-700 bg-slate-950 px-2 text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Animation Controls */}
                <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                      <Wand2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      Animation
                    </span>
                    <button
                      type="button"
                      onClick={() => onReplayAnim(activeSelector)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-sky-300 hover:bg-slate-700"
                    >
                      <RefreshCw className="h-3 w-3" /> Replay
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={activeOverride.animation || 'none'}
                      onChange={(e) => updateOverride({ animation: e.target.value })}
                      className="h-8 rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-white"
                    >
                      {ANIMATION_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-[11px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={Boolean(activeOverride.animLoop)}
                        onChange={(e) => updateOverride({ animLoop: e.target.checked })}
                        className="accent-primary-500"
                      />
                      <span>Loop ({activeOverride.animDuration || 0.6}s)</span>
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* Quick Insert Elements */}
            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                  <Layers className="h-3.5 w-3.5 text-primary-400" aria-hidden="true" />
                  Insert Element on This View
                </span>
                <span className="font-mono text-[10.5px] text-slate-400">{ve.blocks.length} added</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { type: 'text', label: 'Text', icon: Type },
                  { type: 'button', label: 'Button', icon: Link2 },
                  { type: 'shape', label: 'Shape', icon: Square },
                  { type: 'image', label: 'Photo', icon: ImageIcon },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addQuickBlock(item.type)}
                      className="inline-flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 py-2 text-[11px] font-semibold text-slate-200 transition-colors hover:border-primary-500 hover:text-white"
                    >
                      <Icon className="h-3.5 w-3.5 text-primary-400" aria-hidden="true" />
                      <span>+{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {Object.keys(ve.overrides).length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400">
                  Modified Selectors ({Object.keys(ve.overrides).length})
                </p>
                <div className="space-y-1">
                  {Object.keys(ve.overrides).map((sel) => (
                    <div
                      key={sel}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSelector(sel)}
                        className="truncate font-mono text-[11px] text-sky-300 hover:underline"
                      >
                        {sel}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOverride(sel)}
                        aria-label={`Reset ${sel}`}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= PRO CODE EDITOR (IDE) TAB ================= */}
        {mainTab === 'code' && (
          <div className="space-y-3">
            {/* Code IDE Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-1 border-b border-slate-800 pb-2">
              {CODE_SUBTABS.map((t) => {
                const Icon = t.icon;
                const active = codeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCodeTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-800 text-sky-300 border border-slate-700'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* SUB-TAB A: ELEMENT JSX + LIVE TAILWIND INTELLISENSE */}
            {codeTab === 'jsx' && (
              <div className="space-y-3">
                {activeSelector && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-200">
                        Live Tailwind Classes for <code className="text-sky-300">{activeSelector}</code>
                      </span>
                      <span className="text-[10.5px] text-slate-400">Type any class (e.g. bg-primary-600, hover:scale-105)</span>
                    </div>
                    <ProCodeEditor
                      testId="inview-tailwind-editor"
                      value={currentClassName}
                      onChange={(val) => updateOverride({ className: val })}
                      language="tailwind"
                      filename="className.tailwind"
                      height="84px"
                      placeholder="bg-primary-600 text-white rounded-2xl px-6 py-3 hover:bg-primary-700"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setInspectScope('selected')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        inspectScope === 'selected' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Selected Element JSX
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectScope('page')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        inspectScope === 'page' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Full View JSX (&lt;main&gt;)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => addNewScript('react')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:border-sky-500/60 whitespace-nowrap"
                  >
                    <Plus className="h-3 w-3" /> Edit with React Script
                  </button>
                </div>

                <ProCodeEditor
                  testId="inview-jsx-viewer"
                  value={liveElementJsx}
                  language="jsx"
                  readOnly
                  filename={inspectScope === 'page' ? `${pathname.replace(/^\//, '') || 'HomePage'}.jsx` : `${selectedEl?.tag || 'Element'}.jsx`}
                  height={activeSelector ? '310px' : '430px'}
                />
              </div>
            )}

            {/* SUB-TAB B: REAL-TIME JS / REACT / JQUERY SCRIPT IDE */}
            {codeTab === 'script' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => addNewScript('react')}
                    className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-500 whitespace-nowrap"
                  >
                    + React + Tailwind
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewScript('jquery')}
                    className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-500 whitespace-nowrap"
                  >
                    + jQuery ($)
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewScript('js')}
                    className="rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-600 whitespace-nowrap"
                  >
                    + Vanilla JS
                  </button>
                </div>

                {ve.scripts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ve.scripts.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedScriptId(s.id)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                          activeScript?.id === s.id
                            ? 'border-sky-500 bg-sky-500/20 text-sky-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {s.engine.toUpperCase()} · {s.name}
                      </button>
                    ))}
                  </div>
                )}

                {activeScript ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                      <input
                        type="text"
                        value={activeScript.name}
                        onChange={(e) => updateScript(activeScript.id, { name: e.target.value })}
                        aria-label="Script name"
                        className="h-8 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-semibold text-white"
                      />
                      <select
                        value={activeScript.engine}
                        onChange={(e) => updateScript(activeScript.id, { engine: e.target.value })}
                        aria-label="Script engine"
                        className="h-8 rounded-lg border border-slate-700 bg-slate-900 px-2 text-xs text-slate-200"
                      >
                        <option value="react">React</option>
                        <option value="jquery">jQuery</option>
                        <option value="js">JS</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteScript(activeScript.id)}
                        aria-label="Delete script"
                        className="grid h-8 w-8 place-items-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <ProCodeEditor
                      testId="inview-script-editor"
                      value={activeScript.code}
                      onChange={(code) => updateScript(activeScript.id, { code })}
                      language={activeScript.engine === 'react' ? 'jsx' : 'js'}
                      filename={`${activeScript.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${activeScript.engine === 'react' ? 'jsx' : 'js'}`}
                      height="320px"
                      onRun={handleRunLiveScript}
                    />

                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300">
                        <input
                          type="checkbox"
                          checked={activeScript.enabled}
                          onChange={(e) => updateScript(activeScript.id, { enabled: e.target.checked })}
                          className="accent-primary-500"
                        />
                        <span>Auto-run on {activeScript.route || '*'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleRunLiveScript}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 whitespace-nowrap"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Run Live (Ctrl+Enter)</span>
                      </button>
                    </div>

                    {scriptOutput && (
                      <div
                        className={`rounded-xl border p-2.5 font-mono text-[11px] whitespace-pre-wrap ${
                          scriptOutput.ok
                            ? 'border-emerald-700/60 bg-emerald-950/50 text-emerald-200'
                            : 'border-rose-700/60 bg-rose-950/50 text-rose-200'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-1.5 font-sans font-semibold">
                          {scriptOutput.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                          )}
                          <span>{scriptOutput.ok ? 'Console Output' : 'Execution Error'}</span>
                        </div>
                        {scriptOutput.error || scriptOutput.output}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/60 p-6 text-center">
                    <Code2 className="mx-auto mb-2 h-6 w-6 text-sky-400" aria-hidden="true" />
                    <p className="font-semibold text-white">Write JS, React, or jQuery with Full IntelliSense</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Click <strong>+ React + Tailwind</strong> or <strong>+ jQuery ($)</strong> above to run scripts live on this view with autocomplete for <code>TrendGr</code>, <code>React</code>, <code>$</code>, and Tailwind CSS classes.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* SUB-TAB C: LIVE CUSTOM CSS + FULL COMPILED KEYFRAMES */}
            {codeTab === 'css' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-800 w-fit">
                  <button
                    type="button"
                    onClick={() => setCssViewMode('custom')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      cssViewMode === 'custom' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Live Custom CSS
                  </button>
                  <button
                    type="button"
                    onClick={() => setCssViewMode('compiled')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      cssViewMode === 'compiled' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Full Compiled Stylesheet
                  </button>
                </div>

                {cssViewMode === 'custom' ? (
                  <ProCodeEditor
                    testId="inview-css-editor"
                    value={ve.customCss || ''}
                    onChange={(customCss) => onChangeVe((prev) => ({ ...prev, customCss }))}
                    language="css"
                    filename="storefront-overrides.css"
                    height="380px"
                    placeholder={`/* Applied live on ${pathname} */\nmain h1 {\n  letter-spacing: -0.02em;\n}`}
                  />
                ) : (
                  <ProCodeEditor
                    testId="inview-compiled-css"
                    value={compiledCss}
                    language="css"
                    readOnly
                    filename="compiled-visual-editor.css"
                    height="380px"
                  />
                )}
              </div>
            )}

            {/* SUB-TAB D: FULL PAGE JSX SOURCE & JSON BUNDLE */}
            {codeTab === 'full' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setFullViewMode('page-jsx')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        fullViewMode === 'page-jsx' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Full Page JSX
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullViewMode('json')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        fullViewMode === 'json' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Visual Editor JSON
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {fullViewMode === 'json' && (
                      <button
                        type="button"
                        onClick={applyJsonBundle}
                        className="rounded-lg bg-primary-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-primary-500 whitespace-nowrap"
                      >
                        Apply JSON
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={downloadSnapshot}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:text-white whitespace-nowrap"
                    >
                      <Download className="h-3 w-3" /> Export
                    </button>
                  </div>
                </div>

                {jsonError && fullViewMode === 'json' && (
                  <p className="rounded-lg border border-rose-700/60 bg-rose-950/50 px-3 py-1.5 text-[11px] text-rose-200">
                    {jsonError}
                  </p>
                )}

                {fullViewMode === 'page-jsx' ? (
                  <ProCodeEditor
                    testId="inview-full-page-jsx"
                    value={fullPageJsx}
                    language="jsx"
                    readOnly
                    filename={`${pathname.replace(/^\//, '') || 'HomePage'}.full.jsx`}
                    height="400px"
                  />
                ) : (
                  <ProCodeEditor
                    testId="inview-full-json"
                    value={jsonDraft}
                    onChange={setJsonDraft}
                    language="json"
                    filename="visual-editor-bundle.json"
                    height="400px"
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
