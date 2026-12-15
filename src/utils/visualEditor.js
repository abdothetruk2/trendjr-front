// Pure logic for the Trend Gr Live Visual Editor & Real-Time Script Studio.
// Handles safe URL sanitization, CSS selector generation, animation presets,
// visual override CSS compilation, custom insertable blocks, and state normalization.

export const ANIMATION_PRESETS = [
  { id: 'none', label: 'None', keyframes: '' },
  { id: 'fade-in', label: 'Fade In', keyframes: 've-fade-in' },
  { id: 'slide-up', label: 'Slide Up', keyframes: 've-slide-up' },
  { id: 'slide-left', label: 'Slide In', keyframes: 've-slide-left' },
  { id: 'zoom-in', label: 'Zoom In', keyframes: 've-zoom-in' },
  { id: 'float', label: 'Float Loop', keyframes: 've-float', defaultLoop: true },
  { id: 'pulse-soft', label: 'Soft Pulse', keyframes: 've-pulse-soft', defaultLoop: true },
  { id: 'bounce-gentle', label: 'Gentle Bounce', keyframes: 've-bounce-gentle', defaultLoop: true },
  { id: 'shimmer', label: 'Shimmer Glow', keyframes: 've-shimmer', defaultLoop: true },
];

export const SHAPE_VARIANTS = [
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'pill', label: 'Pill Banner' },
  { id: 'circle', label: 'Circle' },
  { id: 'badge', label: 'Promo Badge' },
  { id: 'card', label: 'Feature Card' },
  { id: 'divider', label: 'Accent Divider' },
];

export const DEFAULT_VISUAL_EDITOR = Object.freeze({
  enabled: true,
  overrides: {},
  blocks: [],
  scripts: [],
  customCss: '',
});

const SAFE_URL_RE = /^(\/(?!\/)[^\s"'<>]*|https?:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:[+\d\s-]+)$/i;
const SAFE_COLOR_RE = /^(#[0-9a-f]{3,8}|rgb\([^;{}]+\)|rgba\([^;{}]+\)|hsl\([^;{}]+\)|transparent)$/i;
const SAFE_LENGTH_RE = /^(\d{1,4}(\.\d{1,2})?(px|%|rem|em|vw|vh)|auto|fit-content)$/i;
const SAFE_SELECTOR_RE = /^[a-zA-Z0-9_\-#.\s:>[\]="'(),*+~^$|]+$/;

export function sanitizeUrl(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  if (!SAFE_URL_RE.test(value)) return '';
  return value;
}

export function sanitizeColor(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  return SAFE_COLOR_RE.test(value) ? value : '';
}

export function sanitizeLength(raw) {
  const value = String(raw || '').trim();
  if (!value) return '';
  return SAFE_LENGTH_RE.test(value) ? value : '';
}

export function sanitizeSelector(raw) {
  const value = String(raw || '').trim().slice(0, 240);
  if (!value || !SAFE_SELECTOR_RE.test(value)) return '';
  if (/[{};]|javascript:|expression\(/i.test(value)) return '';
  return value;
}

export function sanitizeClassName(raw) {
  const value = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  if (!value) return '';
  // Allow valid Tailwind tokens including variants (md:hover:bg-primary-600/80), arbitrary [values], and negatives
  return value
    .split(' ')
    .filter((tok) => tok && /^[a-zA-Z0-9_\-:/.[\]#%(),!]+$/.test(tok))
    .join(' ');
}

export function sanitizeCustomCss(raw) {
  const value = String(raw || '').slice(0, 24000);
  if (!value.trim()) return '';
  // Block HTML tag breakouts or legacy CSS expressions
  return value
    .replace(/<\/?style[^>]*>/gi, '')
    .replace(/<\/?script[^>]*>/gi, '')
    .replace(/expression\s*\(/gi, '/* blocked */(')
    .replace(/javascript\s*:/gi, '/* blocked */:');
}

/**
 * Generates a compact, readable, stable CSS selector for a DOM element.
 */
export function generateUniqueSelector(el, root = typeof document !== 'undefined' ? document : null) {
  if (!el || !el.tagName) return '';
  const tag = String(el.tagName).toLowerCase();
  if (el.id && /^[a-zA-Z][\w-]{0,60}$/.test(el.id)) {
    return `#${el.id}`;
  }
  const testId = el.getAttribute?.('data-testid');
  if (testId && /^[a-zA-Z0-9_-]{1,60}$/.test(testId)) {
    return `[data-testid="${testId}"]`;
  }

  const parts = [];
  let current = el;
  let depth = 0;
  while (current && current.nodeType === 1 && depth < 5) {
    const curTag = String(current.tagName).toLowerCase();
    if (curTag === 'body' || curTag === 'html') break;
    if (current.id && /^[a-zA-Z][\w-]{0,60}$/.test(current.id)) {
      parts.unshift(`#${current.id}`);
      break;
    }

    let segment = curTag;
    const classes = typeof current.className === 'string'
      ? current.className
        .split(/\s+/)
        .filter((c) => c && /^[a-zA-Z_-][a-zA-Z0-9_-]{1,36}$/.test(c) && !c.startsWith('ve-') && !c.includes(':'))
        .slice(0, 2)
      : [];
    if (classes.length) segment += `.${classes.join('.')}`;

    const parent = current.parentElement;
    if (parent && parent.children) {
      const sameTagSiblings = Array.from(parent.children).filter((child) => child.tagName === current.tagName);
      if (sameTagSiblings.length > 1) {
        const idx = sameTagSiblings.indexOf(current) + 1;
        segment += `:nth-of-type(${idx})`;
      }
    }

    parts.unshift(segment);
    const candidate = parts.join(' > ');
    if (root && typeof root.querySelectorAll === 'function') {
      try {
        if (root.querySelectorAll(candidate).length === 1) return candidate;
      } catch {
        // continue climbing
      }
    }
    current = parent;
    depth += 1;
  }
  return parts.join(' > ') || tag;
}

export function createCustomBlock(type = 'text', anchorSelector = 'main', placement = 'after') {
  const id = `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const safeAnchor = sanitizeSelector(anchorSelector) || 'main';
  const base = {
    id,
    type,
    anchorSelector: safeAnchor,
    placement: ['before', 'after', 'inside-start', 'inside-end', 'floating'].includes(placement) ? placement : 'after',
    route: '*',
    width: type === 'shape' ? '180px' : 'auto',
    height: type === 'shape' ? '120px' : 'auto',
    x: 24,
    y: 120,
    fontSize: type === 'button' ? '14px' : '16px',
    fontWeight: type === 'button' ? '700' : '600',
    color: type === 'button' ? '#ffffff' : '#161124',
    bgColor: type === 'button' ? '#4e0d6c' : type === 'shape' ? '#f3e7fa' : '#ffffff',
    borderColor: type === 'button' ? 'transparent' : '#e7d0f4',
    borderRadius: type === 'button' ? '14px' : '16px',
    padding: type === 'button' ? '12px 22px' : '14px 18px',
    shadow: 'soft',
    animation: 'fade-in',
    animDuration: 0.6,
    animDelay: 0,
    animLoop: false,
  };

  if (type === 'button') {
    return {
      ...base,
      text: 'Explore Limited Deals',
      href: '/offers',
    };
  }
  if (type === 'shape') {
    return {
      ...base,
      shape: 'badge',
      text: 'NEW DROP',
      color: '#4e0d6c',
      bgColor: '#f3e7fa',
      borderRadius: '9999px',
      width: '160px',
      height: '44px',
      padding: '8px 16px',
    };
  }
  if (type === 'image') {
    return {
      ...base,
      imgSrc: '/assets/aistudio/gift_af49a764.jpeg',
      alt: 'Featured Trend Gr showcase',
      href: '/shop',
      width: '320px',
      height: '180px',
      padding: '0px',
      bgColor: 'transparent',
      borderColor: 'transparent',
    };
  }
  return {
    ...base,
    text: 'Direct-from-source savings with fast 2–4 day shipping across Europe.',
  };
}

export function createLiveScript({
  name = 'Custom Enhancement',
  engine = 'jquery',
  selector = 'h1',
  route = '*',
  code = '',
} = {}) {
  const safeSel = sanitizeSelector(selector) || 'h1';
  const defaultSnippets = {
    jquery: `// Runs with jQuery ($) and window.TrendGr SDK\nconst $el = $(${JSON.stringify(safeSel)});\n$el.css({ transition: 'transform 220ms ease' });\n$el.on('mouseenter.tgr', function () { $(this).css('transform', 'scale(1.02)'); });\n$el.on('mouseleave.tgr', function () { $(this).css('transform', 'none'); });\nreturn 'Enhanced ' + $el.length + ' element(s)';`,
    react: `// Mount a live React widget inside or after the selected element\nconst { React, mountReact } = TrendGr;\nfunction PromoBadge() {\n  const [clicks, setClicks] = React.useState(0);\n  return React.createElement(\n    'button',\n    {\n      type: 'button',\n      onClick: () => setClicks((c) => c + 1),\n      className: 'inline-flex items-center gap-2 rounded-xl bg-primary-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary-700',\n    },\n    clicks ? 'Claimed x' + clicks : 'VIP Instant Perk'\n  );\n}\nmountReact(${JSON.stringify(safeSel)}, PromoBadge, { position: 'after' });\nreturn 'Mounted React widget at ' + ${JSON.stringify(safeSel)};`,
    js: `// Runs with native DOM APIs and window.TrendGr SDK\nconst el = document.querySelector(${JSON.stringify(safeSel)});\nif (!el) return 'Selector not found on this route';\nel.dataset.trendgrEnhanced = 'true';\nreturn 'Updated ' + el.tagName.toLowerCase();`,
  };
  return {
    id: `scr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(name || 'Custom Script').slice(0, 80),
    engine: ['jquery', 'react', 'js'].includes(engine) ? engine : 'jquery',
    selector: safeSel,
    route: String(route || '*').slice(0, 120),
    enabled: true,
    code: code || defaultSnippets[engine] || defaultSnippets.jquery,
  };
}

export function routeMatches(pattern, pathname) {
  const p = String(pattern || '*').trim();
  const path = String(pathname || '/');
  if (!p || p === '*') return true;
  if (p.endsWith('*')) {
    return path.startsWith(p.slice(0, -1));
  }
  return path === p;
}

export function normalizeVisualState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const overrides = {};
  if (src.overrides && typeof src.overrides === 'object' && !Array.isArray(src.overrides)) {
    for (const [sel, patch] of Object.entries(src.overrides).slice(0, 120)) {
      const cleanSel = sanitizeSelector(sel);
      if (!cleanSel || !patch || typeof patch !== 'object') continue;
      overrides[cleanSel] = {
        text: typeof patch.text === 'string' ? patch.text.slice(0, 2000) : undefined,
        className: typeof patch.className === 'string' ? sanitizeClassName(patch.className) : undefined,
        href: typeof patch.href === 'string' ? sanitizeUrl(patch.href) : undefined,
        imgSrc: typeof patch.imgSrc === 'string' ? sanitizeUrl(patch.imgSrc) : undefined,
        width: sanitizeLength(patch.width),
        height: sanitizeLength(patch.height),
        fontSize: sanitizeLength(patch.fontSize),
        fontWeight: ['400', '500', '600', '700', '800', '900'].includes(String(patch.fontWeight || ''))
          ? String(patch.fontWeight)
          : '',
        color: sanitizeColor(patch.color),
        bgColor: sanitizeColor(patch.bgColor),
        borderRadius: sanitizeLength(patch.borderRadius),
        padding: typeof patch.padding === 'string' && /^[\d.\spxrem%]{1,40}$/.test(patch.padding.trim())
          ? patch.padding.trim()
          : '',
        opacity: patch.opacity !== undefined && patch.opacity !== '' && Number.isFinite(Number(patch.opacity))
          ? Math.max(0, Math.min(1, Number(patch.opacity)))
          : '',
        hidden: Boolean(patch.hidden),
        animation: ANIMATION_PRESETS.some((a) => a.id === patch.animation) ? patch.animation : 'none',
        animDuration: Number.isFinite(Number(patch.animDuration)) ? Math.max(0.15, Math.min(10, Number(patch.animDuration))) : 0.6,
        animDelay: Number.isFinite(Number(patch.animDelay)) ? Math.max(0, Math.min(5, Number(patch.animDelay))) : 0,
        animLoop: Boolean(patch.animLoop),
        route: typeof patch.route === 'string' ? patch.route.slice(0, 120) : '*',
      };
    }
  }

  const blocks = Array.isArray(src.blocks)
    ? src.blocks
        .filter((b) => b && typeof b === 'object' && typeof b.id === 'string')
        .slice(0, 60)
        .map((b) => ({
          ...b,
          anchorSelector: sanitizeSelector(b.anchorSelector) || 'main',
          href: sanitizeUrl(b.href),
          imgSrc: sanitizeUrl(b.imgSrc),
          color: sanitizeColor(b.color) || '#161124',
          bgColor: sanitizeColor(b.bgColor) || 'transparent',
          borderColor: sanitizeColor(b.borderColor) || 'transparent',
          width: sanitizeLength(b.width) || 'auto',
          height: sanitizeLength(b.height) || 'auto',
          fontSize: sanitizeLength(b.fontSize) || '15px',
          borderRadius: sanitizeLength(b.borderRadius) || '14px',
          animation: ANIMATION_PRESETS.some((a) => a.id === b.animation) ? b.animation : 'none',
          animDuration: Number.isFinite(Number(b.animDuration)) ? Math.max(0.15, Math.min(10, Number(b.animDuration))) : 0.6,
          animDelay: Number.isFinite(Number(b.animDelay)) ? Math.max(0, Math.min(5, Number(b.animDelay))) : 0,
          animLoop: Boolean(b.animLoop),
        }))
    : [];

  const scripts = Array.isArray(src.scripts)
    ? src.scripts
        .filter((s) => s && typeof s === 'object' && typeof s.id === 'string')
        .slice(0, 40)
        .map((s) => ({
          id: s.id,
          name: String(s.name || 'Custom Script').slice(0, 80),
          engine: ['jquery', 'react', 'js'].includes(s.engine) ? s.engine : 'jquery',
          selector: sanitizeSelector(s.selector) || '',
          route: String(s.route || '*').slice(0, 120),
          enabled: s.enabled !== false,
          code: String(s.code || '').slice(0, 12000),
        }))
    : [];

  return {
    enabled: src.enabled !== false,
    overrides,
    blocks,
    scripts,
    customCss: sanitizeCustomCss(src.customCss),
  };
}

/**
 * Compiles Visual Editor element overrides + keyframe library into clean CSS.
 */
export function buildVisualEditorCss(state, pathname = '/') {
  const norm = normalizeVisualState(state);
  if (!norm.enabled) return '';

  const rules = [
    `@keyframes ve-fade-in { from { opacity: 0; } to { opacity: 1; } }`,
    `@keyframes ve-slide-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }`,
    `@keyframes ve-slide-left { from { opacity: 0; transform: translateX(22px); } to { opacity: 1; transform: none; } }`,
    `@keyframes ve-zoom-in { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }`,
    `@keyframes ve-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }`,
    `@keyframes ve-pulse-soft { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.03); opacity: 0.92; } }`,
    `@keyframes ve-bounce-gentle { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-8px); } 60% { transform: translateY(-3px); } }`,
    `@keyframes ve-shimmer { 0%, 100% { box-shadow: 0 0 0 0 rgb(78 13 108 / 0.15); } 50% { box-shadow: 0 0 22px 2px rgb(160 82 201 / 0.35); } }`,
  ];

  for (const [selector, o] of Object.entries(norm.overrides)) {
    if (!routeMatches(o.route, pathname)) continue;
    const decls = [];
    if (o.hidden) decls.push('display: none !important;');
    if (o.width) decls.push(`width: ${o.width} !important; max-width: 100% !important;`);
    if (o.height) decls.push(`height: ${o.height} !important;`);
    if (o.fontSize) decls.push(`font-size: ${o.fontSize} !important;`);
    if (o.fontWeight) decls.push(`font-weight: ${o.fontWeight} !important;`);
    if (o.color) decls.push(`color: ${o.color} !important;`);
    if (o.bgColor) decls.push(`background-color: ${o.bgColor} !important;`);
    if (o.borderRadius) decls.push(`border-radius: ${o.borderRadius} !important;`);
    if (o.padding) decls.push(`padding: ${o.padding} !important;`);
    if (o.opacity !== '' && o.opacity !== undefined) decls.push(`opacity: ${o.opacity} !important;`);
    if (o.animation && o.animation !== 'none') {
      const preset = ANIMATION_PRESETS.find((a) => a.id === o.animation);
      if (preset?.keyframes) {
        const iter = o.animLoop ? 'infinite' : '1 both';
        decls.push(`animation: ${preset.keyframes} ${o.animDuration}s ease-out ${o.animDelay}s ${iter} !important;`);
      }
    }
    if (decls.length) {
      rules.push(`${selector} { ${decls.join(' ')} }`);
    }
  }

  if (norm.customCss) {
    rules.push(`/* Custom Visual Editor Styles */\n${norm.customCss}`);
  }

  return rules.join('\n');
}

export function animationStyleFor(item) {
  if (!item || !item.animation || item.animation === 'none') return undefined;
  const preset = ANIMATION_PRESETS.find((a) => a.id === item.animation);
  if (!preset?.keyframes) return undefined;
  const dur = Number.isFinite(Number(item.animDuration)) ? item.animDuration : 0.6;
  const delay = Number.isFinite(Number(item.animDelay)) ? item.animDelay : 0;
  const iter = item.animLoop ? 'infinite' : '1 both';
  return `${preset.keyframes} ${dur}s ease-out ${delay}s ${iter}`;
}
