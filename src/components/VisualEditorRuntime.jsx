import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Code2, Sliders } from 'lucide-react';
import { useSiteSettings } from '../settings/SiteSettingsContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { saveLocalExtPrefs } from '../settings/localPrefs';
import api, { getErrorMessage } from '../services/api';
import { getImageUrl } from '../utils/product';
import {
  animationStyleFor,
  buildVisualEditorCss,
  generateUniqueSelector,
  normalizeVisualState,
  routeMatches,
  sanitizeClassName,
  sanitizeSelector,
  sanitizeUrl,
} from '../utils/visualEditor';
import { initTrendGrRuntimeSdk, loadJQuery, unmountAllReact } from '../plugins/runtimeSdk';

const InViewVisualDock = lazy(() => import('./visual-editor/InViewVisualDock'));

const MSG_READY = 'trendgr:ve-ready';
const MSG_DRAFT = 'trendgr:ve-draft';
const MSG_SELECT = 'trendgr:ve-select';
const MSG_RESIZE = 'trendgr:ve-resize';
const MSG_PICK_MODE = 'trendgr:ve-pick-mode';
const MSG_HIGHLIGHT = 'trendgr:ve-highlight';
const MSG_RUN_SCRIPT = 'trendgr:ve-run-script';
const MSG_SCRIPT_RESULT = 'trendgr:ve-script-result';
const MSG_REPLAY_ANIM = 'trendgr:ve-replay-anim';

function isVisualEditorFrame() {
  if (typeof window === 'undefined' || window.parent === window) return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('ve') === '1') {
      sessionStorage.setItem('trendgr_ve_mode', '1');
      return true;
    }
    return sessionStorage.getItem('trendgr_ve_mode') === '1';
  } catch {
    return false;
  }
}

function isPreviewOrDevHost() {
  if (typeof window === 'undefined') return false;
  const host = String(window.location.hostname || '').toLowerCase();
  return (
    host === 'localhost'
    || host === '127.0.0.1'
    || host.endsWith('.run.app')
    || host.endsWith('.local')
  );
}

function hasExplicitEditorQuery() {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('ve') === '1' || params.get('ve') === 'view' || params.get('editor') === '1';
  } catch {
    return false;
  }
}

function getDirectEditableText(el) {
  if (!el) return '';
  if (el.childElementCount === 0) return (el.textContent || '').trim();
  const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim());
  if (textNodes.length) return textNodes.map((n) => n.textContent.trim()).join(' ');
  return (el.textContent || '').trim().slice(0, 300);
}

function applySafeText(el, nextText) {
  if (!el || typeof nextText !== 'string') return;
  if (!el.dataset.veOrigText) {
    el.dataset.veOrigText = getDirectEditableText(el);
  }
  if (el.childElementCount === 0) {
    el.textContent = nextText;
    return;
  }
  const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim());
  if (textNodes.length > 0) {
    textNodes[0].textContent = nextText;
    for (let i = 1; i < textNodes.length; i += 1) textNodes[i].textContent = '';
  } else {
    el.textContent = nextText;
  }
}

function describeElement(el) {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  const tag = el.tagName.toLowerCase();
  const img = tag === 'img' ? el : el.querySelector('img');
  const link = tag === 'a' ? el : el.closest('a');
  return {
    selector: generateUniqueSelector(el, document),
    tag,
    text: getDirectEditableText(el),
    className: typeof el.className === 'string' ? el.className.replace(/\s+/g, ' ').trim() : '',
    imgSrc: img?.getAttribute('src') || '',
    href: link?.getAttribute('href') || '',
    rect: {
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    computed: {
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      color: cs.color,
      bgColor: cs.backgroundColor,
      borderRadius: cs.borderRadius,
    },
  };
}

function BlockRenderer({ block, isVeMode, onSelectBlock }) {
  const anim = animationStyleFor(block);
  const shadowMap = {
    none: 'none',
    soft: '0 8px 24px rgb(17 26 46 / 0.08)',
    strong: '0 16px 36px rgb(17 26 46 / 0.18)',
  };

  const baseStyle = {
    width: block.width && block.width !== 'auto' ? block.width : undefined,
    height: block.height && block.height !== 'auto' ? block.height : undefined,
    maxWidth: '100%',
    fontSize: block.fontSize || '15px',
    fontWeight: block.fontWeight || '600',
    color: block.color || '#161124',
    backgroundColor: block.bgColor || 'transparent',
    borderColor: block.borderColor || 'transparent',
    borderWidth: block.borderColor && block.borderColor !== 'transparent' ? '1px' : '0px',
    borderStyle: 'solid',
    borderRadius: block.shape === 'circle' ? '9999px' : block.shape === 'pill' || block.shape === 'badge' ? '9999px' : (block.borderRadius || '14px'),
    padding: block.padding || '12px 18px',
    boxShadow: shadowMap[block.shadow] || shadowMap.soft,
    animation: anim,
    position: block.placement === 'floating' ? 'fixed' : 'relative',
    left: block.placement === 'floating' ? `${Number(block.x) || 24}px` : undefined,
    top: block.placement === 'floating' ? `${Number(block.y) || 120}px` : undefined,
    zIndex: block.placement === 'floating' ? 40 : undefined,
    display: block.type === 'button' || block.shape === 'badge' || block.shape === 'pill' ? 'inline-flex' : 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    marginTop: block.placement === 'floating' ? 0 : '10px',
    marginBottom: block.placement === 'floating' ? 0 : '10px',
  };

  const safeHref = sanitizeUrl(block.href);
  const safeImg = sanitizeUrl(block.imgSrc);

  const handleClick = (e) => {
    if (isVeMode) {
      e.preventDefault();
      e.stopPropagation();
      onSelectBlock?.(block.id);
    }
  };

  if (block.type === 'image') {
    const imgNode = (
      <img
        src={safeImg ? getImageUrl(safeImg) : '/assets/aistudio/gift_af49a764.jpeg'}
        alt={block.alt || block.text || 'Store visual element'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: baseStyle.borderRadius,
          display: 'block',
        }}
      />
    );
    return safeHref && !isVeMode ? (
      <a href={safeHref} data-ve-block={block.id} style={{ ...baseStyle, padding: 0, overflow: 'hidden' }}>
        {imgNode}
      </a>
    ) : (
      <div data-ve-block={block.id} onClick={handleClick} style={{ ...baseStyle, padding: 0, overflow: 'hidden' }}>
        {imgNode}
      </div>
    );
  }

  if (block.type === 'button') {
    if (safeHref && !isVeMode) {
      return (
        <a
          href={safeHref}
          data-ve-block={block.id}
          style={{ ...baseStyle, textDecoration: 'none', cursor: 'pointer' }}
        >
          {block.text || 'Shop Now'}
        </a>
      );
    }
    return (
      <button
        type="button"
        data-ve-block={block.id}
        onClick={handleClick}
        style={{ ...baseStyle, cursor: 'pointer' }}
      >
        {block.text || 'Shop Now'}
      </button>
    );
  }

  if (block.type === 'shape' && block.shape === 'divider') {
    return (
      <div
        data-ve-block={block.id}
        onClick={handleClick}
        style={{
          ...baseStyle,
          width: block.width && block.width !== 'auto' ? block.width : '100%',
          height: block.height && block.height !== 'auto' ? block.height : '4px',
          padding: 0,
          backgroundColor: block.bgColor && block.bgColor !== 'transparent' ? block.bgColor : '#4e0d6c',
        }}
      />
    );
  }

  return (
    <div data-ve-block={block.id} onClick={handleClick} style={baseStyle}>
      {block.text || ''}
    </div>
  );
}

async function executeUserScript(script) {
  if (!script || !script.code || !script.code.trim()) {
    return { ok: true, output: 'No code to run.' };
  }
  const sdk = window.TrendGr || initTrendGrRuntimeSdk();
  const engine = script.engine || 'jquery';
  let $ = window.jQuery || null;
  if (engine === 'jquery' || /\$|jQuery/.test(script.code)) {
    try {
      $ = await loadJQuery();
    } catch {
      $ = null;
    }
  }
  const target = script.selector ? document.querySelector(sanitizeSelector(script.selector)) : null;
  const logs = [];
  const consoleProxy = {
    log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
    warn: (...args) => logs.push(`WARN: ${args.join(' ')}`),
    error: (...args) => logs.push(`ERR: ${args.join(' ')}`),
  };

  try {
    // Runs admin-authored storefront scripts in an inner async scope so both direct access
    // (React, $, TrendGr) and destructuring (const { React, mountReact } = TrendGr) work cleanly.
    const fn = new Function(
      '$', 'jQuery', 'React', 'TrendGr', 'target', 'selector', 'console',
      `return (async () => {\n"use strict";\n${script.code}\n})();`,
    );
    const result = await fn($, $, sdk.React, sdk, target, script.selector || '', consoleProxy);
    const rendered = result !== undefined
      ? (typeof result === 'object' ? JSON.stringify(result) : String(result))
      : '';
    const combined = [...logs, rendered].filter(Boolean).join('\n');
    return { ok: true, output: combined || 'Executed successfully.' };
  } catch (err) {
    return { ok: false, error: err?.message || String(err), output: logs.join('\n') };
  }
}

export default function VisualEditorRuntime() {
  const { settings, refresh } = useSiteSettings();
  const { user } = useAuth();
  const toast = useToast();
  const { pathname } = useLocation();
  const veFrameMode = useMemo(isVisualEditorFrame, []);
  const isAdmin = user?.role === 'admin';
  const canUseInViewDock = !veFrameMode && (isAdmin || hasExplicitEditorQuery() || isPreviewOrDevHost());

  const [dockOpen, setDockOpen] = useState(() => !veFrameMode && hasExplicitEditorQuery());
  const [dockInitialMode, setDockInitialMode] = useState('visual'); // 'visual' | 'code'
  const [draftVe, setDraftVe] = useState(null);
  const [history, setHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  const [pickMode, setPickMode] = useState(true);
  const [selectedEl, setSelectedEl] = useState(null);
  const [selectedSelector, setSelectedSelector] = useState('');
  const [hoverRect, setHoverRect] = useState(null);
  const [hoverLabel, setHoverLabel] = useState('');
  const [selectedRect, setSelectedRect] = useState(null);
  const [portalHosts, setPortalHosts] = useState([]);
  const resizeRef = useRef(null);

  const interactiveMode = veFrameMode || dockOpen;

  const activeVe = useMemo(
    () => normalizeVisualState(interactiveMode && draftVe ? draftVe : settings.visualEditor),
    [interactiveMode, draftVe, settings.visualEditor],
  );

  // Sync local in-view draft when opening the dock
  const ensureDraftReady = useCallback(() => {
    setDraftVe((prev) => prev || normalizeVisualState(settings.visualEditor));
  }, [settings.visualEditor]);

  const openDock = useCallback((mode = 'visual') => {
    ensureDraftReady();
    setDockInitialMode(mode);
    setDockOpen(true);
    setPickMode(mode === 'visual');
  }, [ensureDraftReady]);

  const closeDock = useCallback(() => {
    setDockOpen(false);
    setHoverRect(null);
    setSelectedRect(null);
  }, []);

  const commitDraftVe = useCallback((updater) => {
    setDraftVe((prev) => {
      const base = prev || normalizeVisualState(settings.visualEditor);
      const next = typeof updater === 'function' ? updater(base) : updater;
      setHistory((h) => [...h.slice(-19), base]);
      return next;
    });
  }, [settings.visualEditor]);

  const handleUndo = useCallback(() => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setDraftVe(prev);
  }, [history]);

  const handleSaveInView = useCallback(async () => {
    setSaving(true);
    try {
      const normalized = normalizeVisualState(draftVe || settings.visualEditor);
      saveLocalExtPrefs({ visualEditor: normalized });
      let publishedRemote = false;
      if (isAdmin) {
        try {
          await api.put('/api/admin/settings', { visualEditor: normalized });
          publishedRemote = true;
        } catch {
          // Local prefs fallback keeps edits live in this browser
        }
      }
      await refresh();
      setHistory([]);
      toast.success(
        publishedRemote
          ? 'Visual & Code changes published live!'
          : 'Saved to local storefront preview!',
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }, [draftVe, settings.visualEditor, isAdmin, refresh, toast]);

  // Keyboard shortcut: Ctrl+Shift+E / Cmd+Shift+E opens or closes the In-View Visual & Code Editor
  useEffect(() => {
    if (!canUseInViewDock || !activeVe.enabled) return undefined;
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (dockOpen) closeDock();
        else openDock('code');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canUseInViewDock, activeVe.enabled, dockOpen, openDock, closeDock]);

  // 1. Always initialize global window.TrendGr Developer Runtime SDK
  useEffect(() => {
    initTrendGrRuntimeSdk();
  }, []);

  // 2. Inject compiled Visual Editor CSS (sizing, typography, colors, animations, customCss)
  useEffect(() => {
    const css = buildVisualEditorCss(activeVe, pathname);
    let tag = document.getElementById('trendgr-ve-css');
    if (!tag) {
      tag = document.createElement('style');
      tag.id = 'trendgr-ve-css';
      document.head.appendChild(tag);
    }
    tag.textContent = css;
  }, [activeVe, pathname]);

  // 3. Apply safe DOM text / className / photo / href overrides for active route
  useEffect(() => {
    if (!activeVe.enabled) return undefined;
    const applyOverrides = () => {
      for (const [selector, cfg] of Object.entries(activeVe.overrides || {})) {
        if (!routeMatches(cfg.route, pathname)) continue;
        const safeSel = sanitizeSelector(selector);
        if (!safeSel) continue;
        let nodes = [];
        try {
          nodes = Array.from(document.querySelectorAll(safeSel));
        } catch {
          continue;
        }
        for (const el of nodes) {
          if (typeof cfg.text === 'string' && cfg.text.length > 0) {
            applySafeText(el, cfg.text);
          }
          if (typeof cfg.className === 'string' && cfg.className.length > 0) {
            const safeClasses = sanitizeClassName(cfg.className);
            if (safeClasses) {
              if (el.dataset.veOrigClass === undefined && typeof el.className === 'string') {
                el.dataset.veOrigClass = el.className;
              }
              if (el.className !== safeClasses) {
                el.className = safeClasses;
              }
            }
          }
          if (cfg.imgSrc) {
            const safeImg = sanitizeUrl(cfg.imgSrc);
            const img = el.tagName === 'IMG' ? el : el.querySelector('img');
            if (img && safeImg) {
              const resolved = getImageUrl(safeImg);
              if (img.getAttribute('src') !== resolved) img.setAttribute('src', resolved);
            }
          }
          if (cfg.href) {
            const safeHref = sanitizeUrl(cfg.href);
            const link = el.tagName === 'A' ? el : el.closest('a');
            if (link && safeHref && link.getAttribute('href') !== safeHref) {
              link.setAttribute('href', safeHref);
            }
          }
        }
      }
    };

    applyOverrides();
    const timer = window.setTimeout(applyOverrides, 350);
    return () => window.clearTimeout(timer);
  }, [activeVe, pathname]);

  // 4. Mount anchor hosts for custom inserted blocks (rendered via React Portals — zero innerHTML)
  useEffect(() => {
    const existing = document.querySelectorAll('[data-ve-portal-host]');
    existing.forEach((node) => node.remove());

    if (!activeVe.enabled || !activeVe.blocks.length) {
      setPortalHosts([]);
      return undefined;
    }

    const created = [];
    const matching = activeVe.blocks.filter((b) => routeMatches(b.route, pathname));
    for (const block of matching) {
      if (block.placement === 'floating') {
        const host = document.createElement('div');
        host.setAttribute('data-ve-portal-host', block.id);
        document.body.appendChild(host);
        created.push({ block, host });
        continue;
      }

      const safeAnchor = sanitizeSelector(block.anchorSelector) || 'main';
      let anchor = null;
      try {
        anchor = document.querySelector(safeAnchor);
      } catch {
        anchor = document.querySelector('main');
      }
      if (!anchor) anchor = document.querySelector('main') || document.body;
      if (!anchor) continue;

      const host = document.createElement('div');
      host.setAttribute('data-ve-portal-host', block.id);
      if (block.placement === 'before' && anchor.parentElement) {
        anchor.parentElement.insertBefore(host, anchor);
      } else if (block.placement === 'after' && anchor.parentElement) {
        anchor.parentElement.insertBefore(host, anchor.nextSibling);
      } else if (block.placement === 'inside-start') {
        anchor.prepend(host);
      } else {
        anchor.appendChild(host);
      }
      created.push({ block, host });
    }
    setPortalHosts(created);

    return () => {
      for (const item of created) item.host.remove();
    };
  }, [activeVe, pathname]);

  // 5. Execute saved & enabled real-time scripts on the live storefront (not preview iframe unless Run Now is triggered)
  useEffect(() => {
    if (veFrameMode || !activeVe.enabled) return undefined;
    const enabledScripts = (activeVe.scripts || []).filter(
      (s) => s.enabled && s.code && routeMatches(s.route, pathname),
    );
    if (!enabledScripts.length) return undefined;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      for (const script of enabledScripts) {
        if (cancelled) break;
        await executeUserScript(script);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      unmountAllReact();
    };
  }, [activeVe.enabled, activeVe.scripts, pathname, veFrameMode]);

  const highlightSelector = useCallback((rawSel) => {
    const sel = sanitizeSelector(rawSel);
    setSelectedSelector(sel);
    if (!sel) {
      setSelectedEl(null);
      setSelectedRect(null);
      return;
    }
    try {
      const el = document.querySelector(sel);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const info = describeElement(el);
        setSelectedEl(info);
        const r = el.getBoundingClientRect();
        setSelectedRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      } else {
        setSelectedEl({ selector: sel, tag: 'element', text: '', className: '' });
        setSelectedRect(null);
      }
    } catch {
      setSelectedRect(null);
    }
  }, []);

  const replayAnimation = useCallback((rawSel) => {
    const sel = sanitizeSelector(rawSel);
    if (!sel) return;
    try {
      const el = document.querySelector(sel);
      if (el) {
        const prev = el.style.animation;
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = prev;
      }
    } catch {
      // ignore
    }
  }, []);

  // 6. Visual Editor Studio iframe postMessage bridge (?ve=1 inside /admin/visual-editor)
  useEffect(() => {
    if (!veFrameMode) return undefined;

    function onMessage(event) {
      if (event.origin !== window.location.origin || !event.data || typeof event.data !== 'object') return;
      const { type } = event.data;

      if (type === MSG_DRAFT) {
        setDraftVe(event.data.visualEditor || null);
      } else if (type === MSG_PICK_MODE) {
        setPickMode(Boolean(event.data.enabled));
      } else if (type === MSG_HIGHLIGHT) {
        highlightSelector(event.data.selector);
      } else if (type === MSG_REPLAY_ANIM) {
        replayAnimation(event.data.selector);
      } else if (type === MSG_RUN_SCRIPT) {
        executeUserScript(event.data.script).then((res) => {
          window.parent.postMessage(
            { type: MSG_SCRIPT_RESULT, scriptId: event.data.script?.id || '', ...res },
            window.location.origin,
          );
        });
      }
    }

    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: MSG_READY, pathname }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [veFrameMode, pathname, highlightSelector, replayAnimation]);

  // 7. Interactive Hover + Click-to-Select + Corner Resize Handle (works BOTH in iframe AND in-view dock!)
  useEffect(() => {
    if (!interactiveMode || !pickMode) {
      setHoverRect(null);
      return undefined;
    }

    const isOverlay = (node) => Boolean(node?.closest?.('[data-ve-chrome="1"], [data-ve-dock="1"]'));

    const onMove = (e) => {
      if (resizeRef.current) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || isOverlay(el) || el === document.body || el === document.documentElement) {
        setHoverRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setHoverRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      setHoverLabel(`${el.tagName.toLowerCase()} · ${Math.round(r.width)}×${Math.round(r.height)}`);
    };

    const onClick = (e) => {
      if (resizeRef.current) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || isOverlay(el) || el === document.body || el === document.documentElement) return;
      e.preventDefault();
      e.stopPropagation();
      const info = describeElement(el);
      if (!info) return;
      setSelectedSelector(info.selector);
      setSelectedEl(info);
      const r = el.getBoundingClientRect();
      setSelectedRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      if (veFrameMode) {
        window.parent.postMessage({ type: MSG_SELECT, element: info }, window.location.origin);
      }
    };

    const refreshSelectedBox = () => {
      if (!selectedSelector) return;
      try {
        const el = document.querySelector(selectedSelector);
        if (el) {
          const r = el.getBoundingClientRect();
          setSelectedRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        }
      } catch {
        // ignore
      }
    };

    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', refreshSelectedBox, true);
    window.addEventListener('resize', refreshSelectedBox);

    return () => {
      document.removeEventListener('mousemove', onMove, true);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', refreshSelectedBox, true);
      window.removeEventListener('resize', refreshSelectedBox);
    };
  }, [interactiveMode, pickMode, selectedSelector, veFrameMode]);

  const startDragResize = (e) => {
    if (!selectedSelector) return;
    e.preventDefault();
    e.stopPropagation();
    let el = null;
    try {
      el = document.querySelector(selectedSelector);
    } catch {
      return;
    }
    if (!el) return;
    const rect = el.getBoundingClientRect();
    resizeRef.current = {
      el,
      startX: e.clientX,
      startY: e.clientY,
      startW: rect.width,
      startH: rect.height,
    };

    const onMove = (ev) => {
      if (!resizeRef.current) return;
      const nextW = Math.max(24, Math.round(resizeRef.current.startW + (ev.clientX - resizeRef.current.startX)));
      const nextH = Math.max(20, Math.round(resizeRef.current.startH + (ev.clientY - resizeRef.current.startY)));
      resizeRef.current.el.style.width = `${nextW}px`;
      resizeRef.current.el.style.height = `${nextH}px`;
      const r = resizeRef.current.el.getBoundingClientRect();
      setSelectedRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      if (veFrameMode) {
        window.parent.postMessage(
          { type: MSG_RESIZE, selector: selectedSelector, width: `${nextW}px`, height: `${nextH}px` },
          window.location.origin,
        );
      } else {
        setDraftVe((prev) => {
          const base = prev || normalizeVisualState(settings.visualEditor);
          return {
            ...base,
            overrides: {
              ...base.overrides,
              [selectedSelector]: {
                ...(base.overrides[selectedSelector] || { route: pathname }),
                width: `${nextW}px`,
                height: `${nextH}px`,
              },
            },
          };
        });
      }
    };

    const onUp = () => {
      resizeRef.current = null;
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
    };

    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  };

  return (
    <>
      {/* Render custom inserted Visual Editor blocks cleanly via React Portals */}
      {portalHosts.map(({ block, host }) =>
        createPortal(
          <BlockRenderer
            key={block.id}
            block={block}
            isVeMode={interactiveMode}
            onSelectBlock={(id) => {
              if (veFrameMode) {
                window.parent?.postMessage({ type: 'trendgr:ve-select-block', blockId: id }, window.location.origin);
              }
            }}
          />,
          host,
        ),
      )}

      {/* Interactive Selection & Drag-to-Resize Chrome */}
      {interactiveMode && pickMode && hoverRect && (
        <div
          data-ve-chrome="1"
          style={{
            position: 'fixed',
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
            border: '1.5px dashed #7c3aed',
            backgroundColor: 'rgba(124, 58, 237, 0.06)',
            pointerEvents: 'none',
            zIndex: 9998,
            borderRadius: '4px',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: '-22px',
              left: 0,
              backgroundColor: '#4e0d6c',
              color: '#ffffff',
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: '4px',
              whiteSpace: 'nowrap',
            }}
          >
            {hoverLabel}
          </span>
        </div>
      )}

      {interactiveMode && selectedRect && (
        <div
          data-ve-chrome="1"
          style={{
            position: 'fixed',
            top: selectedRect.top,
            left: selectedRect.left,
            width: selectedRect.width,
            height: selectedRect.height,
            border: '2px solid #4e0d6c',
            boxShadow: '0 0 0 3px rgba(78, 13, 108, 0.18)',
            pointerEvents: 'none',
            zIndex: 9999,
            borderRadius: '4px',
          }}
        >
          <button
            type="button"
            title="Drag to resize element"
            aria-label="Drag to resize element"
            onMouseDown={startDragResize}
            style={{
              position: 'absolute',
              right: '-7px',
              bottom: '-7px',
              width: '14px',
              height: '14px',
              borderRadius: '4px',
              backgroundColor: '#4e0d6c',
              border: '2px solid #ffffff',
              cursor: 'nwse-resize',
              pointerEvents: 'auto',
              boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
            }}
          />
        </div>
      )}

      {/* Floating In-View Launcher Bar (Available directly in View Mode when Visual Editor is active) */}
      {canUseInViewDock && activeVe.enabled && !dockOpen && (
        <div
          data-ve-dock="1"
          data-testid="inview-editor-launcher"
          className="fixed bottom-16 left-1/2 z-[9990] flex -translate-x-1/2 items-center gap-1 rounded-xl border border-slate-700/90 bg-slate-900/95 p-1 text-white shadow-xl backdrop-blur-md md:bottom-4"
        >
          <button
            type="button"
            onClick={() => openDock('visual')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-primary-500 whitespace-nowrap"
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Visual Editor</span>
          </button>
          <button
            type="button"
            onClick={() => openDock('code')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Code IDE</span>
          </button>
        </div>
      )}

      {/* Lazy-Loaded In-View Visual & Pro Code Editor Dock */}
      {canUseInViewDock && activeVe.enabled && dockOpen && (
        <Suspense
          fallback={
            <div
              data-ve-dock="1"
              className="fixed inset-y-0 end-0 z-[10010] flex w-[420px] max-w-[95vw] items-center justify-center border-s border-slate-700 bg-[#0b101b] text-xs font-semibold text-slate-300 shadow-2xl"
            >
              Loading Visual &amp; Code IDE…
            </div>
          }
        >
          <InViewVisualDock
            ve={activeVe}
            onChangeVe={commitDraftVe}
            onUndo={handleUndo}
            canUndo={history.length > 0}
            onSave={handleSaveInView}
            saving={saving}
            isAdmin={isAdmin}
            pathname={pathname}
            brandName={settings.branding?.siteName || 'trend-gr'}
            initialMode={dockInitialMode}
            pickMode={pickMode}
            onTogglePickMode={setPickMode}
            selectedEl={selectedEl}
            onSelectSelector={highlightSelector}
            onReplayAnim={replayAnimation}
            onRunScript={executeUserScript}
            onClose={closeDock}
          />
        </Suspense>
      )}
    </>
  );
}
