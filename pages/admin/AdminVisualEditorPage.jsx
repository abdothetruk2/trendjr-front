import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MousePointerClick, Sparkles, Plus, Code2, Play, Save, RotateCcw,
  Monitor, Tablet, Smartphone, Trash2, EyeOff, Eye, Upload, Layers,
  Sliders, Square, Type, Image as ImageIcon, Link2, RefreshCw, CheckCircle2,
  AlertCircle, Wand2, Copy, ExternalLink, Braces,
} from 'lucide-react';
import api, { getErrorMessage } from '../../src/services/api';
import { useSiteSettings } from '../../src/settings/SiteSettingsContext';
import { saveLocalExtPrefs } from '../../src/settings/localPrefs';
import { useToast } from '../../src/context/ToastContext';
import { uploadImage } from '../../src/components/admin/ImageField';
import ProCodeEditor from '../../src/components/visual-editor/ProCodeEditor';
import {
  ANIMATION_PRESETS,
  DEFAULT_VISUAL_EDITOR,
  SHAPE_VARIANTS,
  buildVisualEditorCss,
  createCustomBlock,
  createLiveScript,
  normalizeVisualState,
} from '../../src/utils/visualEditor';
import { enhanceElementText } from '../../src/utils/seoEnhancer';

const ROUTES = [
  { path: '/', label: 'Homepage (/)' },
  { path: '/shop', label: 'Shop (/shop)' },
  { path: '/offers', label: 'Offers (/offers)' },
  { path: '/sitemap', label: 'Sitemap (/sitemap)' },
  { path: '/about', label: 'About (/about)' },
  { path: '/faq', label: 'FAQ (/faq)' },
];

const DEVICES = [
  { id: 'desktop', label: 'Desktop', icon: Monitor, width: '100%' },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: '820px' },
  { id: 'mobile', label: 'Mobile', icon: Smartphone, width: '390px' },
];

const SCRIPT_TEMPLATES = {
  jquery: [
    {
      label: 'Hover Glow & Scale',
      code: (sel) => `// jQuery live hover enhancement\nconst $el = $(${JSON.stringify(sel)});\n$el.css({ transition: 'all 240ms ease' });\n$el.on('mouseenter.tgr', function () {\n  $(this).css({ transform: 'translateY(-3px)', boxShadow: '0 14px 30px rgba(78,13,108,0.18)' });\n}).on('mouseleave.tgr', function () {\n  $(this).css({ transform: 'none', boxShadow: '' });\n});\nreturn 'Attached hover glow to ' + $el.length + ' element(s)';`,
    },
    {
      label: 'Urgency Badge Strip',
      code: (sel) => `// Inserts a compact live promo badge after the selected element\nconst $target = $(${JSON.stringify(sel)}).first();\nif (!$target.length) return 'Selector not found';\n$target.next('.tgr-jq-badge').remove();\n$('<div class="tgr-jq-badge"></div>')\n  .text('Express 2–4 Day EU Dispatch • Verified Store')\n  .css({ display: 'inline-block', marginTop: '8px', padding: '5px 12px', borderRadius: '9999px', background: '#4e0d6c', color: '#fff', fontSize: '12px', fontWeight: 700 })\n  .insertAfter($target);\nreturn 'Inserted badge after ' + ${JSON.stringify(sel)};`,
    },
  ],
  react: [
    {
      label: 'Interactive VIP Coupon Widget',
      code: (sel) => `// Mounts a live React component right next to the selected element\nconst { React, mountReact } = TrendGr;\nfunction VipOfferWidget() {\n  const [copied, setCopied] = React.useState(false);\n  return React.createElement(\n    'div',\n    { className: 'mt-3 inline-flex items-center gap-3 rounded-2xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-semibold text-purple-900 shadow-xs' },\n    React.createElement('span', null, 'Extra 10% OFF with code TREND10'),\n    React.createElement(\n      'button',\n      {\n        type: 'button',\n        onClick: () => { navigator.clipboard?.writeText('TREND10'); setCopied(true); },\n        className: 'rounded-lg bg-purple-800 px-3 py-1 text-white font-bold hover:bg-purple-900',\n      },\n      copied ? 'Copied!' : 'Copy Code'\n    )\n  );\n}\nmountReact(${JSON.stringify(sel)}, VipOfferWidget, { position: 'after' });\nreturn 'Mounted React VIP widget at ' + ${JSON.stringify(sel)};`,
    },
    {
      label: 'Register Runtime PluginSlot',
      code: () => `// Inject a live React component into any PluginSlot without rebuilding!\nconst { React, registerSlot } = TrendGr;\nfunction TrustStrip() {\n  return React.createElement(\n    'div',\n    { className: 'bg-slate-900 text-amber-200 text-center text-xs font-semibold py-2 px-4' },\n    'Verified Marketplace Quality • 14-Day Hassle-Free Returns'\n  );\n}\nregisterSlot('store.top', 'live-trust-strip', TrustStrip);\nreturn 'Registered runtime slot store.top -> live-trust-strip';`,
    },
  ],
  js: [
    {
      label: 'Smooth Pulse Highlight',
      code: (sel) => `const el = document.querySelector(${JSON.stringify(sel)});\nif (!el) return 'Element not found';\nel.style.transition = 'transform 300ms ease, outline 300ms ease';\nel.style.outline = '2px solid #8ac926';\nel.style.outlineOffset = '4px';\nreturn 'Highlighted ' + el.tagName.toLowerCase();`,
    },
  ],
};

export default function AdminVisualEditorPage() {
  const { settings, refresh } = useSiteSettings();
  const toast = useToast();
  const frameRef = useRef(null);

  const [ve, setVe] = useState(() => normalizeVisualState(settings.visualEditor || DEFAULT_VISUAL_EDITOR));
  const [history, setHistory] = useState([]);
  const [route, setRoute] = useState('/');
  const [device, setDevice] = useState('desktop');
  const [pickMode, setPickMode] = useState(true);
  const [tab, setTab] = useState('element'); // 'element' | 'blocks' | 'scripts'
  const [selectedEl, setSelectedEl] = useState(null); // { selector, tag, text, imgSrc, href, rect }
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [selectedScriptId, setSelectedScriptId] = useState('');
  const [scriptOutput, setScriptOutput] = useState(null); // { ok, output, error }
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Keep initial state synced if settings load after first render
  useEffect(() => {
    if (settings.visualEditor) {
      setVe((prev) => {
        const hasLocalChanges = history.length > 0;
        return hasLocalChanges ? prev : normalizeVisualState(settings.visualEditor);
      });
    }
  }, [settings.visualEditor, history.length]);

  const commitVe = useCallback((updater) => {
    setVe((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setHistory((h) => [...h.slice(-19), prev]);
      return next;
    });
  }, []);

  const postToFrame = useCallback((payload) => {
    frameRef.current?.contentWindow?.postMessage(payload, window.location.origin);
  }, []);

  // Push draft updates to iframe in real time
  useEffect(() => {
    postToFrame({ type: 'trendgr:ve-draft', visualEditor: ve });
  }, [ve, postToFrame]);

  useEffect(() => {
    postToFrame({ type: 'trendgr:ve-pick-mode', enabled: pickMode });
  }, [pickMode, postToFrame]);

  // Listen to messages from live storefront canvas iframe
  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== window.location.origin || !event.data || typeof event.data !== 'object') return;
      const { type } = event.data;
      if (type === 'trendgr:ve-ready') {
        postToFrame({ type: 'trendgr:ve-draft', visualEditor: ve });
        postToFrame({ type: 'trendgr:ve-pick-mode', enabled: pickMode });
      } else if (type === 'trendgr:ve-select' && event.data.element) {
        setSelectedEl(event.data.element);
        if (tab === 'blocks') setTab('element');
      } else if (type === 'trendgr:ve-select-block' && event.data.blockId) {
        setSelectedBlockId(event.data.blockId);
        setTab('blocks');
      } else if (type === 'trendgr:ve-resize' && event.data.selector) {
        const { selector, width, height } = event.data;
        setVe((prev) => ({
          ...prev,
          overrides: {
            ...prev.overrides,
            [selector]: {
              ...(prev.overrides[selector] || { route }),
              width,
              height,
            },
          },
        }));
      } else if (type === 'trendgr:ve-script-result') {
        setScriptOutput({
          ok: Boolean(event.data.ok),
          output: event.data.output || '',
          error: event.data.error || '',
        });
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [ve, pickMode, postToFrame, route, tab]);

  const activeSelector = selectedEl?.selector || '';
  const activeOverride = activeSelector ? (ve.overrides[activeSelector] || {}) : {};
  const activeBlock = useMemo(() => ve.blocks.find((b) => b.id === selectedBlockId) || ve.blocks[0] || null, [ve.blocks, selectedBlockId]);
  const activeScript = useMemo(() => ve.scripts.find((s) => s.id === selectedScriptId) || ve.scripts[0] || null, [ve.scripts, selectedScriptId]);

  const updateOverride = (patch) => {
    if (!activeSelector) return;
    commitVe((prev) => ({
      ...prev,
      overrides: {
        ...prev.overrides,
        [activeSelector]: {
          route: prev.overrides[activeSelector]?.route || '*',
          ...(prev.overrides[activeSelector] || {}),
          ...patch,
        },
      },
    }));
  };

  const removeOverride = (sel) => {
    commitVe((prev) => {
      const next = { ...prev.overrides };
      delete next[sel];
      return { ...prev, overrides: next };
    });
    if (sel === activeSelector) setSelectedEl(null);
  };

  const addBlock = (type) => {
    const block = createCustomBlock(type, activeSelector || 'main', 'after');
    block.route = route;
    commitVe((prev) => ({ ...prev, blocks: [...prev.blocks, block] }));
    setSelectedBlockId(block.id);
    setTab('blocks');
  };

  const updateBlock = (id, patch) => {
    commitVe((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const deleteBlock = (id) => {
    commitVe((prev) => ({ ...prev, blocks: prev.blocks.filter((b) => b.id !== id) }));
    if (selectedBlockId === id) setSelectedBlockId('');
  };

  const addScript = (engine = 'jquery') => {
    const script = createLiveScript({
      name: `${engine.toUpperCase()} Script ${ve.scripts.length + 1}`,
      engine,
      selector: activeSelector || 'h1',
      route,
    });
    commitVe((prev) => ({ ...prev, scripts: [...prev.scripts, script] }));
    setSelectedScriptId(script.id);
    setTab('scripts');
  };

  const updateScript = (id, patch) => {
    commitVe((prev) => ({
      ...prev,
      scripts: prev.scripts.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteScript = (id) => {
    commitVe((prev) => ({ ...prev, scripts: prev.scripts.filter((s) => s.id !== id) }));
    if (selectedScriptId === id) setSelectedScriptId('');
  };

  const runActiveScript = () => {
    if (!activeScript) return;
    setScriptOutput({ ok: true, output: 'Running inside live preview…', error: '' });
    postToFrame({ type: 'trendgr:ve-run-script', script: activeScript });
  };

  const handleUploadPhoto = async (file, onDone) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onDone(url);
      toast.success('Photo uploaded and applied');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSeoEnhanceSelected = () => {
    if (!activeSelector) return;
    const current = activeOverride.text ?? selectedEl?.text ?? '';
    const role = selectedEl?.tag === 'a' || selectedEl?.tag === 'button' ? 'button' : /^h[1-3]$/.test(selectedEl?.tag || '') ? 'heading' : 'paragraph';
    const result = enhanceElementText(current, { role, brand: settings.branding?.siteName || 'trend-gr' });
    updateOverride({ text: result.enhanced });
    toast.success(`SEO Enhanced (${result.beforeScore} → ${result.afterScore}/100)`);
  };

  const handleSeoEnhanceBlock = () => {
    if (!activeBlock) return;
    const role = activeBlock.type === 'button' ? 'button' : 'heading';
    const result = enhanceElementText(activeBlock.text || '', { role, brand: settings.branding?.siteName || 'trend-gr' });
    updateBlock(activeBlock.id, { text: result.enhanced });
    toast.success(`SEO Enhanced (${result.beforeScore} → ${result.afterScore}/100)`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const normalized = normalizeVisualState(ve);
      saveLocalExtPrefs({ visualEditor: normalized });
      try {
        await api.put('/api/admin/settings', { visualEditor: normalized });
      } catch {
        // Remote backend may not yet include visualEditor schema; localPrefs keeps it active
      }
      await refresh();
      setHistory([]);
      toast.success('Visual Editor changes published live!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setVe(prev);
  };

  const deviceWidth = DEVICES.find((d) => d.id === device)?.width || '100%';
  const iframeSrc = `${route}${route.includes('?') ? '&' : '?'}ve=1&preview=1`;

  return (
    <div className="flex h-[calc(100vh-4.5rem)] min-h-[680px] flex-col gap-3">
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 pe-2 border-e border-slate-200">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary-600 text-white">
              <Sliders className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 leading-tight">Live Visual Editor &amp; Script Studio</h1>
              <p className="text-[11px] text-slate-500">Click any element to resize, restyle, animate, or attach jQuery/React scripts</p>
            </div>
          </div>

          {/* Route Picker */}
          <select
            value={route}
            onChange={(e) => { setRoute(e.target.value); setSelectedEl(null); }}
            aria-label="Storefront page"
            className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-primary-500 focus:outline-none"
          >
            {ROUTES.map((r) => (
              <option key={r.path} value={r.path}>{r.label}</option>
            ))}
          </select>

          {/* Device Switcher */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            {DEVICES.map((d) => {
              const Icon = d.icon;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDevice(d.id)}
                  title={d.label}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    device === d.id ? 'bg-white text-primary-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">{d.label}</span>
                </button>
              );
            })}
          </div>

          {/* Element Picker Toggle */}
          <button
            type="button"
            onClick={() => setPickMode((v) => !v)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
              pickMode
                ? 'border-primary-500 bg-primary-50 text-primary-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{pickMode ? 'Selector: ON' : 'Browse Mode'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`${route}${route.includes('?') ? '&' : '?'}ve=view`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 px-3 text-xs font-bold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open in Live View</span>
          </Link>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={ve.enabled}
              onChange={(e) => commitVe((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="rounded accent-primary-600"
            />
            <span>Active</span>
          </label>
          <button
            type="button"
            disabled={!history.length}
            onClick={handleUndo}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Undo
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-primary-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving ? 'Publishing…' : 'Save & Publish'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Live Storefront Canvas + Right 3-Tab Studio Inspector */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        {/* Live Interactive Canvas */}
        <div className="flex min-h-[420px] flex-1 flex-col items-center justify-start overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-3">
          <div
            className="flex h-full min-h-[540px] flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-md transition-all duration-200"
            style={{ width: deviceWidth, maxWidth: '100%' }}
          >
            <iframe
              ref={frameRef}
              key={iframeSrc}
              src={iframeSrc}
              title="Trend Gr Live Visual Editor Canvas"
              className="h-full w-full flex-1 border-0 bg-white"
            />
          </div>
        </div>

        {/* Right Studio Inspector */}
        <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:w-[460px]">
          {/* 4-Tab Navigation */}
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 p-1 gap-0.5">
            {[
              { id: 'element', label: 'Edit', icon: Sliders },
              { id: 'blocks', label: 'Add', icon: Plus },
              { id: 'scripts', label: 'JS / React', icon: Code2 },
              { id: 'code', label: 'Full Code', icon: Braces },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    tab === item.id
                      ? 'bg-white text-primary-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
            {/* TAB 1: ELEMENT STYLE, CONTENT, RESIZE & ANIMATION */}
            {tab === 'element' && (
              <>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-700">Selected CSS Selector</span>
                    {activeSelector && (
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard?.writeText(activeSelector); toast.success('Selector copied'); }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-600 hover:underline"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" /> Copy
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={activeSelector}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedEl((prev) => ({ ...(prev || { tag: 'div' }), selector: val }));
                      postToFrame({ type: 'trendgr:ve-highlight', selector: val });
                    }}
                    placeholder="Click any element on the left canvas…"
                    className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-[11px] text-slate-800 focus:border-primary-500 focus:outline-none"
                  />
                  {!activeSelector && (
                    <p className="mt-2 text-[11px] text-slate-500">
                      Click any heading, button, photo, or card in the live store on the left to inspect, resize (drag the purple corner handle), replace content, or animate it.
                    </p>
                  )}
                </div>

                {activeSelector && (
                  <>
                    {/* Replace Text + SEO Enhance */}
                    <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-800">Replace Text</label>
                        <button
                          type="button"
                          onClick={handleSeoEnhanceSelected}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-500/25"
                        >
                          <Sparkles className="h-3 w-3" aria-hidden="true" /> SEO Enhance
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={activeOverride.text ?? selectedEl?.text ?? ''}
                        onChange={(e) => updateOverride({ text: e.target.value })}
                        placeholder="Type new text…"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-900 focus:border-primary-500 focus:outline-none"
                      />

                      {/* Replace Photo */}
                      <div className="pt-1">
                        <label className="font-bold text-slate-800">Replace Photo URL</label>
                        <div className="mt-1 flex gap-1.5">
                          <input
                            type="text"
                            value={activeOverride.imgSrc ?? selectedEl?.imgSrc ?? ''}
                            onChange={(e) => updateOverride({ imgSrc: e.target.value })}
                            placeholder="/uploads/… or https://…"
                            className="h-8 flex-1 rounded-lg border border-slate-200 px-2.5 text-[11px]"
                          />
                          <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                            <Upload className="h-3 w-3" aria-hidden="true" />
                            <span>{uploading ? '…' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleUploadPhoto(e.target.files?.[0], (url) => updateOverride({ imgSrc: url }))}
                            />
                          </label>
                        </div>
                      </div>

                      {/* Replace Link */}
                      <div className="pt-1">
                        <label className="font-bold text-slate-800">Button / Link URL</label>
                        <input
                          type="text"
                          value={activeOverride.href ?? selectedEl?.href ?? ''}
                          onChange={(e) => updateOverride({ href: e.target.value })}
                          placeholder="/offers or https://…"
                          className="mt-1 h-8 w-full rounded-lg border border-slate-200 px-2.5 text-[11px]"
                        />
                      </div>

                      {/* Live Tailwind Classes with IntelliSense */}
                      <div className="pt-1 space-y-1">
                        <label className="font-bold text-slate-800">Tailwind Classes (IntelliSense)</label>
                        <ProCodeEditor
                          testId="admin-ve-tailwind-editor"
                          value={activeOverride.className ?? selectedEl?.className ?? ''}
                          onChange={(className) => updateOverride({ className })}
                          language="tailwind"
                          filename="element.tailwind"
                          height="76px"
                          placeholder="bg-primary-600 text-white rounded-xl px-5 py-2.5 hover:bg-primary-700"
                        />
                      </div>
                    </div>

                    {/* Sizing, Typography & Style */}
                    <div className="space-y-3 rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">Size, Typography &amp; Style</span>
                        <button
                          type="button"
                          onClick={() => updateOverride({ hidden: !activeOverride.hidden })}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                            activeOverride.hidden ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {activeOverride.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          {activeOverride.hidden ? 'Hidden' : 'Visible'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-slate-500">Width (drag handle or type)</label>
                          <input
                            type="text"
                            value={activeOverride.width || ''}
                            onChange={(e) => updateOverride({ width: e.target.value })}
                            placeholder={selectedEl?.rect ? `${selectedEl.rect.width}px` : 'auto'}
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Height</label>
                          <input
                            type="text"
                            value={activeOverride.height || ''}
                            onChange={(e) => updateOverride({ height: e.target.value })}
                            placeholder={selectedEl?.rect ? `${selectedEl.rect.height}px` : 'auto'}
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Font Size</label>
                          <input
                            type="text"
                            value={activeOverride.fontSize || ''}
                            onChange={(e) => updateOverride({ fontSize: e.target.value })}
                            placeholder="e.g. 24px"
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Font Weight</label>
                          <select
                            value={activeOverride.fontWeight || ''}
                            onChange={(e) => updateOverride({ fontWeight: e.target.value })}
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                          >
                            <option value="">Default</option>
                            <option value="400">Regular (400)</option>
                            <option value="600">Semibold (600)</option>
                            <option value="700">Bold (700)</option>
                            <option value="800">ExtraBold (800)</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Text Color</label>
                          <div className="mt-0.5 flex gap-1">
                            <input
                              type="color"
                              value={activeOverride.color || '#161124'}
                              onChange={(e) => updateOverride({ color: e.target.value })}
                              className="h-8 w-9 cursor-pointer rounded border border-slate-200 p-0.5"
                            />
                            <input
                              type="text"
                              value={activeOverride.color || ''}
                              onChange={(e) => updateOverride({ color: e.target.value })}
                              placeholder="#161124"
                              className="h-8 flex-1 rounded-lg border border-slate-200 px-2 font-mono text-[11px]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Background</label>
                          <div className="mt-0.5 flex gap-1">
                            <input
                              type="color"
                              value={activeOverride.bgColor || '#ffffff'}
                              onChange={(e) => updateOverride({ bgColor: e.target.value })}
                              className="h-8 w-9 cursor-pointer rounded border border-slate-200 p-0.5"
                            />
                            <input
                              type="text"
                              value={activeOverride.bgColor || ''}
                              onChange={(e) => updateOverride({ bgColor: e.target.value })}
                              placeholder="transparent"
                              className="h-8 flex-1 rounded-lg border border-slate-200 px-2 font-mono text-[11px]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Border Radius</label>
                          <input
                            type="text"
                            value={activeOverride.borderRadius || ''}
                            onChange={(e) => updateOverride({ borderRadius: e.target.value })}
                            placeholder="e.g. 16px"
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-500">Padding</label>
                          <input
                            type="text"
                            value={activeOverride.padding || ''}
                            onChange={(e) => updateOverride({ padding: e.target.value })}
                            placeholder="e.g. 12px 20px"
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Opacity</span>
                          <span>{activeOverride.opacity === '' || activeOverride.opacity === undefined ? '100%' : `${Math.round(Number(activeOverride.opacity) * 100)}%`}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={activeOverride.opacity === '' || activeOverride.opacity === undefined ? 1 : activeOverride.opacity}
                          onChange={(e) => updateOverride({ opacity: Number(e.target.value) })}
                          className="w-full accent-primary-600"
                        />
                      </div>
                    </div>

                    {/* Animation Controller */}
                    <div className="space-y-2.5 rounded-xl border border-primary-200/70 bg-primary-50/40 p-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-bold text-primary-900">
                          <Wand2 className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                          Animation Control
                        </span>
                        <button
                          type="button"
                          onClick={() => postToFrame({ type: 'trendgr:ve-replay-anim', selector: activeSelector })}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-primary-700 shadow-xs hover:bg-primary-100"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" /> Replay
                        </button>
                      </div>

                      <select
                        value={activeOverride.animation || 'none'}
                        onChange={(e) => {
                          const preset = ANIMATION_PRESETS.find((p) => p.id === e.target.value);
                          updateOverride({
                            animation: e.target.value,
                            animLoop: preset?.defaultLoop ? true : activeOverride.animLoop,
                          });
                        }}
                        className="h-8 w-full rounded-lg border border-primary-200 bg-white px-2 text-xs font-semibold text-slate-800"
                      >
                        {ANIMATION_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>{p.label}</option>
                        ))}
                      </select>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-slate-600">Duration ({activeOverride.animDuration || 0.6}s)</label>
                          <input
                            type="range"
                            min="0.2"
                            max="4"
                            step="0.1"
                            value={activeOverride.animDuration || 0.6}
                            onChange={(e) => updateOverride({ animDuration: Number(e.target.value) })}
                            className="w-full accent-primary-600"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-slate-600">Delay ({activeOverride.animDelay || 0}s)</label>
                          <input
                            type="range"
                            min="0"
                            max="3"
                            step="0.1"
                            value={activeOverride.animDelay || 0}
                            onChange={(e) => updateOverride({ animDelay: Number(e.target.value) })}
                            className="w-full accent-primary-600"
                          />
                        </div>
                      </div>

                      <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(activeOverride.animLoop)}
                          onChange={(e) => updateOverride({ animLoop: e.target.checked })}
                          className="accent-primary-600"
                        />
                        <span>Loop animation continuously</span>
                      </label>
                    </div>

                    {/* Quick Jump to Script for This Element */}
                    <button
                      type="button"
                      onClick={() => addScript('jquery')}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Attach jQuery / React Script to This Element</span>
                    </button>
                  </>
                )}

                {/* Existing Element Overrides List */}
                {Object.keys(ve.overrides).length > 0 && (
                  <div className="space-y-1.5 border-t border-slate-200 pt-3">
                    <p className="font-bold text-slate-700">Customized Elements ({Object.keys(ve.overrides).length})</p>
                    <ul className="space-y-1">
                      {Object.keys(ve.overrides).map((sel) => (
                        <li key={sel} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedEl({ selector: sel, tag: 'element' });
                              postToFrame({ type: 'trendgr:ve-highlight', selector: sel });
                            }}
                            className="truncate font-mono text-[11px] text-slate-700 hover:text-primary-700"
                          >
                            {sel}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeOverride(sel)}
                            className="text-slate-400 hover:text-rose-600"
                            title="Reset element"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: ADD TEXT, BUTTON, SHAPE, PHOTO */}
            {tab === 'blocks' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { type: 'text', label: '+ Add Text', icon: Type },
                    { type: 'button', label: '+ Add Button', icon: Link2 },
                    { type: 'shape', label: '+ Add Shape', icon: Square },
                    { type: 'image', label: '+ Add Photo', icon: ImageIcon },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => addBlock(item.type)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-primary-200 bg-primary-50/70 py-2.5 text-xs font-bold text-primary-800 transition-colors hover:bg-primary-100"
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                {ve.blocks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500">
                    <Layers className="mx-auto mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
                    <p className="font-semibold text-slate-700">No added elements yet</p>
                    <p className="mt-1 text-[11px]">Add a promo text, CTA button, decorative shape, or photo banner anywhere on the storefront.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {ve.blocks.map((b, idx) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBlockId(b.id)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                            activeBlock?.id === b.id
                              ? 'border-primary-500 bg-primary-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          #{idx + 1} {b.type}
                        </button>
                      ))}
                    </div>

                    {activeBlock && (
                      <div className="space-y-3 rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-primary-700">{activeBlock.type} Block</span>
                          <button
                            type="button"
                            onClick={() => deleteBlock(activeBlock.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] text-slate-500">Anchor Selector</label>
                            <input
                              type="text"
                              value={activeBlock.anchorSelector}
                              onChange={(e) => updateBlock(activeBlock.id, { anchorSelector: e.target.value })}
                              className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 font-mono text-[11px]"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500">Placement</label>
                            <select
                              value={activeBlock.placement}
                              onChange={(e) => updateBlock(activeBlock.id, { placement: e.target.value })}
                              className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                            >
                              <option value="before">Before Element</option>
                              <option value="after">After Element</option>
                              <option value="inside-start">Inside Top</option>
                              <option value="inside-end">Inside Bottom</option>
                              <option value="floating">Floating Overlay</option>
                            </select>
                          </div>
                        </div>

                        {activeBlock.type === 'shape' && (
                          <div>
                            <label className="text-[11px] text-slate-500">Shape Style</label>
                            <select
                              value={activeBlock.shape || 'badge'}
                              onChange={(e) => updateBlock(activeBlock.id, { shape: e.target.value })}
                              className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                            >
                              {SHAPE_VARIANTS.map((s) => (
                                <option key={s.id} value={s.id}>{s.label}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        {activeBlock.type !== 'image' ? (
                          <div>
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-slate-700">Text Content</label>
                              <button
                                type="button"
                                onClick={handleSeoEnhanceBlock}
                                className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-500/25"
                              >
                                <Sparkles className="h-3 w-3" /> SEO Enhance
                              </button>
                            </div>
                            <input
                              type="text"
                              value={activeBlock.text || ''}
                              onChange={(e) => updateBlock(activeBlock.id, { text: e.target.value })}
                              className="mt-1 h-8 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="text-[11px] font-bold text-slate-700">Photo URL</label>
                            <div className="mt-1 flex gap-1.5">
                              <input
                                type="text"
                                value={activeBlock.imgSrc || ''}
                                onChange={(e) => updateBlock(activeBlock.id, { imgSrc: e.target.value })}
                                className="h-8 flex-1 rounded-lg border border-slate-200 px-2 text-[11px]"
                              />
                              <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-semibold">
                                <Upload className="h-3 w-3" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => handleUploadPhoto(e.target.files?.[0], (url) => updateBlock(activeBlock.id, { imgSrc: url }))}
                                />
                              </label>
                            </div>
                          </div>
                        )}

                        {(activeBlock.type === 'button' || activeBlock.type === 'image') && (
                          <div>
                            <label className="text-[11px] text-slate-500">Click Link URL</label>
                            <input
                              type="text"
                              value={activeBlock.href || ''}
                              onChange={(e) => updateBlock(activeBlock.id, { href: e.target.value })}
                              placeholder="/offers"
                              className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] text-slate-500">Width</label>
                            <input
                              type="text"
                              value={activeBlock.width || 'auto'}
                              onChange={(e) => updateBlock(activeBlock.id, { width: e.target.value })}
                              className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500">Height</label>
                            <input
                              type="text"
                              value={activeBlock.height || 'auto'}
                              onChange={(e) => updateBlock(activeBlock.id, { height: e.target.value })}
                              className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500">Text Color</label>
                            <input
                              type="color"
                              value={activeBlock.color || '#161124'}
                              onChange={(e) => updateBlock(activeBlock.id, { color: e.target.value })}
                              className="mt-0.5 h-8 w-full cursor-pointer rounded border border-slate-200 p-0.5"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500">Fill Color</label>
                            <input
                              type="color"
                              value={activeBlock.bgColor && activeBlock.bgColor.startsWith('#') ? activeBlock.bgColor : '#4e0d6c'}
                              onChange={(e) => updateBlock(activeBlock.id, { bgColor: e.target.value })}
                              className="mt-0.5 h-8 w-full cursor-pointer rounded border border-slate-200 p-0.5"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] text-slate-500">Animation</label>
                          <select
                            value={activeBlock.animation || 'none'}
                            onChange={(e) => updateBlock(activeBlock.id, { animation: e.target.value })}
                            className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                          >
                            {ANIMATION_PRESETS.map((p) => (
                              <option key={p.id} value={p.id}>{p.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {/* TAB 3: REAL-TIME SCRIPT STUDIO (jQuery / React / Vanilla JS) */}
            {tab === 'scripts' && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => addScript('jquery')}
                    className="rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                  >
                    + jQuery Script
                  </button>
                  <button
                    type="button"
                    onClick={() => addScript('react')}
                    className="rounded-xl bg-cyan-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-cyan-700"
                  >
                    + React Widget
                  </button>
                  <button
                    type="button"
                    onClick={() => addScript('js')}
                    className="rounded-xl bg-slate-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-900"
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
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                          activeScript?.id === s.id
                            ? 'border-primary-600 bg-primary-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        [{s.engine}] {s.name}
                      </button>
                    ))}
                  </div>
                )}

                {activeScript ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={activeScript.name}
                        onChange={(e) => updateScript(activeScript.id, { name: e.target.value })}
                        className="h-8 flex-1 rounded-lg border border-slate-200 px-2 text-xs font-bold text-slate-900"
                      />
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={activeScript.enabled}
                          onChange={(e) => updateScript(activeScript.id, { enabled: e.target.checked })}
                          className="accent-primary-600"
                        />
                        Auto
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteScript(activeScript.id)}
                        className="text-slate-400 hover:text-rose-600"
                        title="Delete script"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Easy Element Selector Binding */}
                    <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-200">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">Easy Target Selector</span>
                        {activeSelector && (
                          <button
                            type="button"
                            onClick={() => updateScript(activeScript.id, { selector: activeSelector })}
                            className="rounded-md bg-primary-100 px-2 py-0.5 text-[10px] font-bold text-primary-700 hover:bg-primary-200"
                          >
                            Use Picked Element
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={activeScript.selector || ''}
                        onChange={(e) => updateScript(activeScript.id, { selector: e.target.value })}
                        placeholder="Click any element on canvas or type CSS selector…"
                        className="mt-1 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 font-mono text-[11px]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-slate-500">Engine</label>
                        <select
                          value={activeScript.engine}
                          onChange={(e) => updateScript(activeScript.id, { engine: e.target.value })}
                          className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold"
                        >
                          <option value="jquery">jQuery ($)</option>
                          <option value="react">React (TrendGr)</option>
                          <option value="js">Vanilla JS</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500">Route Scope</label>
                        <input
                          type="text"
                          value={activeScript.route || '*'}
                          onChange={(e) => updateScript(activeScript.id, { route: e.target.value })}
                          placeholder="* or /shop"
                          className="mt-0.5 h-8 w-full rounded-lg border border-slate-200 px-2 font-mono text-[11px]"
                        />
                      </div>
                    </div>

                    {/* Starter Templates */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Snippets:</span>
                      {(SCRIPT_TEMPLATES[activeScript.engine] || []).map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => updateScript(activeScript.id, { code: tpl.code(activeScript.selector || activeSelector || 'h1') })}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-primary-300 hover:text-primary-700"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>

                    {/* Pro IDE Code Editor (JS, React JSX & Tailwind IntelliSense) */}
                    <ProCodeEditor
                      testId="admin-ve-script-editor"
                      value={activeScript.code}
                      onChange={(code) => updateScript(activeScript.id, { code })}
                      language={activeScript.engine === 'react' ? 'jsx' : 'js'}
                      filename={`${activeScript.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${activeScript.engine === 'react' ? 'jsx' : 'js'}`}
                      height="260px"
                      onRun={runActiveScript}
                    />

                    <button
                      type="button"
                      onClick={runActiveScript}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Run Now in Live Preview (Ctrl+Enter)</span>
                    </button>

                    {scriptOutput && (
                      <div
                        className={`rounded-xl border p-2.5 font-mono text-[11px] whitespace-pre-wrap ${
                          scriptOutput.ok
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            : 'border-rose-200 bg-rose-50 text-rose-900'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-1.5 font-sans font-bold">
                          {scriptOutput.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                          )}
                          <span>{scriptOutput.ok ? 'Execution Output' : 'Script Error'}</span>
                        </div>
                        {scriptOutput.error || scriptOutput.output}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500">
                    <Code2 className="mx-auto mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
                    <p className="font-semibold text-slate-700">Real-Time Script Studio</p>
                    <p className="mt-1 text-[11px]">
                      Pick any element on the canvas, then click <strong>+ jQuery Script</strong> or <strong>+ React Widget</strong> to edit and run code live with full JS, React, and Tailwind IntelliSense.
                    </p>
                  </div>
                )}
              </>
            )}

            {/* TAB 4: FULL CSS & JSON CODE STUDIO */}
            {tab === 'code' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Live Custom CSS (Tailwind @apply supported)</span>
                  </div>
                  <ProCodeEditor
                    testId="admin-ve-custom-css"
                    value={ve.customCss || ''}
                    onChange={(customCss) => commitVe((prev) => ({ ...prev, customCss }))}
                    language="css"
                    filename="custom-visual-overrides.css"
                    height="200px"
                    placeholder="/* Applied live to storefront */\nmain h1 {\n  letter-spacing: -0.02em;\n}"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="font-bold text-slate-800">Full Compiled Stylesheet ({route})</span>
                  <ProCodeEditor
                    testId="admin-ve-compiled-css"
                    value={buildVisualEditorCss(ve, route)}
                    language="css"
                    readOnly
                    filename="compiled-visual-editor.css"
                    height="170px"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="font-bold text-slate-800">Full Visual Editor Bundle (JSON)</span>
                  <ProCodeEditor
                    testId="admin-ve-json-bundle"
                    value={JSON.stringify(ve, null, 2)}
                    language="json"
                    readOnly
                    filename="visual-editor-state.json"
                    height="180px"
                  />
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
