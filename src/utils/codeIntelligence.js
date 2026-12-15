// Pure JS, React, JSX, jQuery, Trend Gr SDK & Tailwind CSS IntelliSense engine.
// Also includes a clean DOM-to-React-JSX serializer for inspecting full live page code.

const SPACING_SCALE = {
  '0': '0px',
  '0.5': '0.125rem',
  '1': '0.25rem',
  '1.5': '0.375rem',
  '2': '0.5rem',
  '2.5': '0.625rem',
  '3': '0.75rem',
  '3.5': '0.875rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '7': '1.75rem',
  '8': '2rem',
  '9': '2.25rem',
  '10': '2.5rem',
  '11': '2.75rem',
  '12': '3rem',
  '14': '3.5rem',
  '16': '4rem',
  '20': '5rem',
  '24': '6rem',
};

const COLOR_TOKENS = {
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
  'primary-50': '#f9f2fc',
  'primary-100': '#f3e7fa',
  'primary-200': '#e7d0f4',
  'primary-300': '#d2a8ea',
  'primary-400': '#b573dc',
  'primary-500': '#933ec8',
  'primary-600': '#4e0d6c',
  'primary-700': '#3d0955',
  'primary-800': '#2f0742',
  'primary-900': '#220430',
  secondary: '#111a2e',
  accent: '#8ac926',
  'slate-50': '#f8fafc',
  'slate-100': '#f1f5f9',
  'slate-200': '#e2e8f0',
  'slate-300': '#cbd5e1',
  'slate-400': '#94a3b8',
  'slate-500': '#64748b',
  'slate-600': '#475569',
  'slate-700': '#334155',
  'slate-800': '#1e293b',
  'slate-900': '#0f172a',
  'slate-950': '#020617',
  'purple-50': '#faf5ff',
  'purple-100': '#f3e8ff',
  'purple-200': '#e9d5ff',
  'purple-500': '#a855f7',
  'purple-600': '#9333ea',
  'purple-700': '#7e22ce',
  'purple-800': '#6b21a8',
  'purple-900': '#581c87',
  'indigo-50': '#eef2ff',
  'indigo-500': '#6366f1',
  'indigo-600': '#4f46e5',
  'blue-50': '#eff6ff',
  'blue-500': '#3b82f6',
  'blue-600': '#2563eb',
  'cyan-50': '#ecfeff',
  'cyan-500': '#06b6d4',
  'cyan-600': '#0891b2',
  'emerald-50': '#ecfdf5',
  'emerald-100': '#d1fae5',
  'emerald-500': '#10b981',
  'emerald-600': '#059669',
  'emerald-700': '#047857',
  'amber-50': '#fffbeb',
  'amber-100': '#fef3c7',
  'amber-400': '#fbbf24',
  'amber-500': '#f59e0b',
  'amber-600': '#d97706',
  'rose-50': '#fff1f2',
  'rose-100': '#ffe4e6',
  'rose-500': '#f43f5e',
  'rose-600': '#e11d48',
  'rose-700': '#be123c',
};

export const TAILWIND_VARIANTS = [
  { prefix: 'sm:', css: '@media (min-width: 640px)' },
  { prefix: 'md:', css: '@media (min-width: 768px)' },
  { prefix: 'lg:', css: '@media (min-width: 1024px)' },
  { prefix: 'xl:', css: '@media (min-width: 1280px)' },
  { prefix: '2xl:', css: '@media (min-width: 1536px)' },
  { prefix: 'hover:', css: '&:hover' },
  { prefix: 'focus:', css: '&:focus' },
  { prefix: 'focus-visible:', css: '&:focus-visible' },
  { prefix: 'active:', css: '&:active' },
  { prefix: 'disabled:', css: '&:disabled' },
  { prefix: 'group-hover:', css: '.group:hover &' },
  { prefix: 'dark:', css: '.dark &' },
  { prefix: 'rtl:', css: '[dir="rtl"] &' },
  { prefix: 'first:', css: '&:first-child' },
  { prefix: 'last:', css: '&:last-child' },
];

function buildTailwindCatalog() {
  const entries = new Map();
  const add = (cls, css, category, color = '') => {
    if (!entries.has(cls)) {
      entries.set(cls, { cls, css, category, color });
    }
  };

  // Layout & display
  const layout = [
    ['block', 'display: block;'],
    ['inline-block', 'display: inline-block;'],
    ['inline', 'display: inline;'],
    ['flex', 'display: flex;'],
    ['inline-flex', 'display: inline-flex;'],
    ['grid', 'display: grid;'],
    ['inline-grid', 'display: inline-grid;'],
    ['hidden', 'display: none;'],
    ['contents', 'display: contents;'],
    ['container', 'width: 100%; margin-inline: auto;'],
    ['container-page', 'max-width: var(--container-max); margin-inline: auto; padding-inline: 1rem;'],
    ['relative', 'position: relative;'],
    ['absolute', 'position: absolute;'],
    ['fixed', 'position: fixed;'],
    ['sticky', 'position: sticky;'],
    ['static', 'position: static;'],
    ['inset-0', 'inset: 0px;'],
    ['inset-x-0', 'left: 0px; right: 0px;'],
    ['inset-y-0', 'top: 0px; bottom: 0px;'],
    ['top-0', 'top: 0px;'],
    ['right-0', 'right: 0px;'],
    ['bottom-0', 'bottom: 0px;'],
    ['left-0', 'left: 0px;'],
    ['z-0', 'z-index: 0;'],
    ['z-10', 'z-index: 10;'],
    ['z-20', 'z-index: 20;'],
    ['z-30', 'z-index: 30;'],
    ['z-40', 'z-index: 40;'],
    ['z-50', 'z-index: 50;'],
    ['overflow-hidden', 'overflow: hidden;'],
    ['overflow-auto', 'overflow: auto;'],
    ['overflow-x-auto', 'overflow-x: auto;'],
    ['overflow-y-auto', 'overflow-y: auto;'],
    ['overflow-visible', 'overflow: visible;'],
    ['aspect-square', 'aspect-ratio: 1 / 1;'],
    ['aspect-video', 'aspect-ratio: 16 / 9;'],
    ['aspect-[4/3]', 'aspect-ratio: 4 / 3;'],
    ['object-cover', 'object-fit: cover;'],
    ['object-contain', 'object-fit: contain;'],
    ['object-center', 'object-position: center;'],
  ];
  for (const [cls, css] of layout) add(cls, css, 'layout');

  // Flexbox & Grid
  const flexGrid = [
    ['flex-row', 'flex-direction: row;'],
    ['flex-col', 'flex-direction: column;'],
    ['flex-wrap', 'flex-wrap: wrap;'],
    ['flex-nowrap', 'flex-wrap: nowrap;'],
    ['flex-1', 'flex: 1 1 0%;'],
    ['flex-auto', 'flex: 1 1 auto;'],
    ['flex-none', 'flex: none;'],
    ['shrink-0', 'flex-shrink: 0;'],
    ['grow', 'flex-grow: 1;'],
    ['items-start', 'align-items: flex-start;'],
    ['items-center', 'align-items: center;'],
    ['items-end', 'align-items: flex-end;'],
    ['items-stretch', 'align-items: stretch;'],
    ['items-baseline', 'align-items: baseline;'],
    ['justify-start', 'justify-content: flex-start;'],
    ['justify-center', 'justify-content: center;'],
    ['justify-end', 'justify-content: flex-end;'],
    ['justify-between', 'justify-content: space-between;'],
    ['justify-around', 'justify-content: space-around;'],
    ['justify-evenly', 'justify-content: space-evenly;'],
    ['place-items-center', 'place-items: center;'],
    ['self-center', 'align-self: center;'],
    ['col-span-full', 'grid-column: 1 / -1;'],
  ];
  for (const [cls, css] of flexGrid) add(cls, css, 'flex/grid');
  for (let n = 1; n <= 12; n += 1) {
    add(`grid-cols-${n}`, `grid-template-columns: repeat(${n}, minmax(0, 1fr));`, 'grid');
    if (n <= 6) add(`col-span-${n}`, `grid-column: span ${n} / span ${n};`, 'grid');
  }

  // Spacing (p, px, py, pt, pb, ps, pe, m, mx, my, mt, mb, ms, me, gap, space-y, space-x)
  const spacingProps = [
    ['p', 'padding'],
    ['px', 'padding-inline'],
    ['py', 'padding-block'],
    ['pt', 'padding-top'],
    ['pb', 'padding-bottom'],
    ['ps', 'padding-inline-start'],
    ['pe', 'padding-inline-end'],
    ['m', 'margin'],
    ['mx', 'margin-inline'],
    ['my', 'margin-block'],
    ['mt', 'margin-top'],
    ['mb', 'margin-bottom'],
    ['ms', 'margin-inline-start'],
    ['me', 'margin-inline-end'],
    ['gap', 'gap'],
    ['gap-x', 'column-gap'],
    ['gap-y', 'row-gap'],
  ];
  for (const [k, val] of Object.entries(SPACING_SCALE)) {
    for (const [prefix, prop] of spacingProps) {
      add(`${prefix}-${k}`, `${prop}: ${val};`, 'spacing');
    }
    add(`space-y-${k}`, `& > :not(:first-child) { margin-top: ${val}; }`, 'spacing');
    add(`space-x-${k}`, `& > :not(:first-child) { margin-inline-start: ${val}; }`, 'spacing');
  }
  add('mx-auto', 'margin-inline: auto;', 'spacing');
  add('ms-auto', 'margin-inline-start: auto;', 'spacing');
  add('me-auto', 'margin-inline-end: auto;', 'spacing');

  // Sizing
  const sizing = [
    ['w-full', 'width: 100%;'],
    ['w-auto', 'width: auto;'],
    ['w-fit', 'width: fit-content;'],
    ['w-screen', 'width: 100vw;'],
    ['w-1/2', 'width: 50%;'],
    ['w-1/3', 'width: 33.3333%;'],
    ['w-2/3', 'width: 66.6667%;'],
    ['w-1/4', 'width: 25%;'],
    ['w-3/4', 'width: 75%;'],
    ['h-full', 'height: 100%;'],
    ['h-auto', 'height: auto;'],
    ['h-fit', 'height: fit-content;'],
    ['h-screen', 'height: 100vh;'],
    ['min-h-screen', 'min-height: 100vh;'],
    ['min-h-0', 'min-height: 0px;'],
    ['min-w-0', 'min-width: 0px;'],
    ['max-w-xs', 'max-width: 20rem;'],
    ['max-w-sm', 'max-width: 24rem;'],
    ['max-w-md', 'max-width: 28rem;'],
    ['max-w-lg', 'max-width: 32rem;'],
    ['max-w-xl', 'max-width: 36rem;'],
    ['max-w-2xl', 'max-width: 42rem;'],
    ['max-w-3xl', 'max-width: 48rem;'],
    ['max-w-4xl', 'max-width: 56rem;'],
    ['max-w-5xl', 'max-width: 64rem;'],
    ['max-w-6xl', 'max-width: 72rem;'],
    ['max-w-7xl', 'max-width: 80rem;'],
    ['max-w-full', 'max-width: 100%;'],
    ['max-w-none', 'max-width: none;'],
  ];
  for (const [cls, css] of sizing) add(cls, css, 'sizing');
  for (const [k, val] of Object.entries(SPACING_SCALE)) {
    add(`w-${k}`, `width: ${val};`, 'sizing');
    add(`h-${k}`, `height: ${val};`, 'sizing');
    add(`size-${k}`, `width: ${val}; height: ${val};`, 'sizing');
  }

  // Typography
  const typo = [
    ['text-xs', 'font-size: 0.75rem; line-height: 1rem;'],
    ['text-sm', 'font-size: 0.875rem; line-height: 1.25rem;'],
    ['text-base', 'font-size: 1rem; line-height: 1.5rem;'],
    ['text-lg', 'font-size: 1.125rem; line-height: 1.75rem;'],
    ['text-xl', 'font-size: 1.25rem; line-height: 1.75rem;'],
    ['text-2xl', 'font-size: 1.5rem; line-height: 2rem;'],
    ['text-3xl', 'font-size: 1.875rem; line-height: 2.25rem;'],
    ['text-4xl', 'font-size: 2.25rem; line-height: 2.5rem;'],
    ['text-5xl', 'font-size: 3rem; line-height: 1;'],
    ['font-normal', 'font-weight: 400;'],
    ['font-medium', 'font-weight: 500;'],
    ['font-semibold', 'font-weight: 600;'],
    ['font-bold', 'font-weight: 700;'],
    ['font-extrabold', 'font-weight: 800;'],
    ['font-black', 'font-weight: 900;'],
    ['font-sans', 'font-family: var(--font-sans);'],
    ['font-mono', 'font-family: ui-monospace, SFMono-Regular, monospace;'],
    ['leading-none', 'line-height: 1;'],
    ['leading-tight', 'line-height: 1.25;'],
    ['leading-snug', 'line-height: 1.375;'],
    ['leading-normal', 'line-height: 1.5;'],
    ['leading-relaxed', 'line-height: 1.625;'],
    ['tracking-tight', 'letter-spacing: -0.025em;'],
    ['tracking-normal', 'letter-spacing: 0em;'],
    ['tracking-wide', 'letter-spacing: 0.025em;'],
    ['tracking-wider', 'letter-spacing: 0.05em;'],
    ['text-left', 'text-align: left;'],
    ['text-center', 'text-align: center;'],
    ['text-right', 'text-align: right;'],
    ['uppercase', 'text-transform: uppercase;'],
    ['lowercase', 'text-transform: lowercase;'],
    ['capitalize', 'text-transform: capitalize;'],
    ['truncate', 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;'],
    ['line-clamp-1', 'overflow: hidden; -webkit-line-clamp: 1;'],
    ['line-clamp-2', 'overflow: hidden; -webkit-line-clamp: 2;'],
    ['line-clamp-3', 'overflow: hidden; -webkit-line-clamp: 3;'],
    ['whitespace-nowrap', 'white-space: nowrap;'],
    ['underline', 'text-decoration-line: underline;'],
    ['no-underline', 'text-decoration-line: none;'],
    ['tabular-nums', 'font-variant-numeric: tabular-nums;'],
  ];
  for (const [cls, css] of typo) add(cls, css, 'typography');

  // Colors (bg, text, border, ring, from, to)
  for (const [token, hex] of Object.entries(COLOR_TOKENS)) {
    add(`bg-${token}`, `background-color: ${hex};`, 'color', hex);
    add(`text-${token}`, `color: ${hex};`, 'color', hex);
    add(`border-${token}`, `border-color: ${hex};`, 'color', hex);
    add(`ring-${token}`, `--tw-ring-color: ${hex};`, 'color', hex);
    add(`from-${token}`, `--tw-gradient-from: ${hex};`, 'gradient', hex);
    add(`to-${token}`, `--tw-gradient-to: ${hex};`, 'gradient', hex);
  }

  // Borders, radius, shadows, effects, transitions & transforms
  const visuals = [
    ['border', 'border-width: 1px;'],
    ['border-0', 'border-width: 0px;'],
    ['border-2', 'border-width: 2px;'],
    ['border-t', 'border-top-width: 1px;'],
    ['border-b', 'border-bottom-width: 1px;'],
    ['border-s', 'border-inline-start-width: 1px;'],
    ['border-e', 'border-inline-end-width: 1px;'],
    ['border-dashed', 'border-style: dashed;'],
    ['rounded-none', 'border-radius: 0px;'],
    ['rounded-sm', 'border-radius: 0.125rem;'],
    ['rounded', 'border-radius: 0.25rem;'],
    ['rounded-md', 'border-radius: 0.375rem;'],
    ['rounded-lg', 'border-radius: 0.5rem;'],
    ['rounded-xl', 'border-radius: 0.75rem;'],
    ['rounded-2xl', 'border-radius: 1rem;'],
    ['rounded-3xl', 'border-radius: 1.5rem;'],
    ['rounded-full', 'border-radius: 9999px;'],
    ['shadow-none', 'box-shadow: none;'],
    ['shadow-xs', 'box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);'],
    ['shadow-sm', 'box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1);'],
    ['shadow', 'box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);'],
    ['shadow-md', 'box-shadow: 0 6px 14px -2px rgb(0 0 0 / 0.12);'],
    ['shadow-lg', 'box-shadow: 0 10px 25px -3px rgb(0 0 0 / 0.14);'],
    ['shadow-xl', 'box-shadow: 0 20px 35px -5px rgb(0 0 0 / 0.18);'],
    ['shadow-2xl', 'box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25);'],
    ['ring-1', 'box-shadow: 0 0 0 1px var(--tw-ring-color);'],
    ['ring-2', 'box-shadow: 0 0 0 2px var(--tw-ring-color);'],
    ['outline-none', 'outline: 2px solid transparent;'],
    ['bg-gradient-to-r', 'background-image: linear-gradient(to right, var(--tw-gradient-stops));'],
    ['bg-gradient-to-br', 'background-image: linear-gradient(to bottom right, var(--tw-gradient-stops));'],
    ['bg-gradient-to-b', 'background-image: linear-gradient(to bottom, var(--tw-gradient-stops));'],
    ['bg-gradient-to-t', 'background-image: linear-gradient(to top, var(--tw-gradient-stops));'],
    ['opacity-0', 'opacity: 0;'],
    ['opacity-25', 'opacity: 0.25;'],
    ['opacity-50', 'opacity: 0.5;'],
    ['opacity-75', 'opacity: 0.75;'],
    ['opacity-90', 'opacity: 0.9;'],
    ['opacity-100', 'opacity: 1;'],
    ['backdrop-blur-sm', 'backdrop-filter: blur(4px);'],
    ['backdrop-blur-md', 'backdrop-filter: blur(12px);'],
    ['backdrop-blur-lg', 'backdrop-filter: blur(16px);'],
    ['transition', 'transition-property: color, background-color, border-color, opacity, box-shadow, transform; transition-duration: 150ms;'],
    ['transition-all', 'transition-property: all; transition-duration: 150ms;'],
    ['transition-colors', 'transition-property: color, background-color, border-color; transition-duration: 150ms;'],
    ['transition-transform', 'transition-property: transform; transition-duration: 150ms;'],
    ['transition-opacity', 'transition-property: opacity; transition-duration: 150ms;'],
    ['duration-150', 'transition-duration: 150ms;'],
    ['duration-200', 'transition-duration: 200ms;'],
    ['duration-300', 'transition-duration: 300ms;'],
    ['duration-500', 'transition-duration: 500ms;'],
    ['ease-out', 'transition-timing-function: cubic-bezier(0, 0, 0.2, 1);'],
    ['ease-in-out', 'transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);'],
    ['scale-95', 'transform: scale(0.95);'],
    ['scale-100', 'transform: scale(1);'],
    ['scale-105', 'transform: scale(1.05);'],
    ['scale-110', 'transform: scale(1.1);'],
    ['-translate-y-0.5', 'transform: translateY(-0.125rem);'],
    ['-translate-y-1', 'transform: translateY(-0.25rem);'],
    ['translate-x-0.5', 'transform: translateX(0.125rem);'],
    ['rotate-180', 'transform: rotate(180deg);'],
    ['animate-pulse', 'animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;'],
    ['animate-bounce', 'animation: bounce 1s infinite;'],
    ['animate-spin', 'animation: spin 1s linear infinite;'],
    ['cursor-pointer', 'cursor: pointer;'],
    ['select-none', 'user-select: none;'],
    ['pointer-events-none', 'pointer-events: none;'],
    ['btn-primary', 'Trend Gr primary CTA button style'],
    ['btn-outline', 'Trend Gr secondary outline button style'],
    ['card', 'Trend Gr elevated surface card'],
  ];
  for (const [cls, css] of visuals) add(cls, css, 'style');

  return entries;
}

export const TAILWIND_CATALOG = buildTailwindCatalog();
const TAILWIND_LIST = Array.from(TAILWIND_CATALOG.values());

/**
 * Splits a Tailwind token into its stacked variant prefixes (e.g. "md:hover:") and base utility.
 */
export function splitTailwindVariants(token) {
  const raw = String(token || '').trim();
  const lastColon = raw.lastIndexOf(':');
  if (lastColon === -1) return { variants: '', utility: raw };
  return {
    variants: raw.slice(0, lastColon + 1),
    utility: raw.slice(lastColon + 1),
  };
}

/**
 * Resolves any Tailwind CSS token (including variants and arbitrary [values]) to CSS documentation.
 */
export function lookupTailwindCss(token) {
  const raw = String(token || '').trim();
  if (!raw) return null;
  const { variants, utility } = splitTailwindVariants(raw);
  const exact = TAILWIND_CATALOG.get(utility);
  if (exact) {
    return {
      cls: raw,
      css: variants ? `/* ${variants} */\n${exact.css}` : exact.css,
      category: exact.category,
      color: exact.color,
    };
  }

  // Arbitrary value resolver e.g. w-[320px], bg-[#4e0d6c], text-[15px], p-[18px]
  const arb = utility.match(/^(-?[a-z]+(?:-[a-z]+)?)\-\[([^\]]+)\]$/i);
  if (arb) {
    const [, propKey, val] = arb;
    const map = {
      w: 'width',
      h: 'height',
      'min-w': 'min-width',
      'max-w': 'max-width',
      'min-h': 'min-height',
      'max-h': 'max-height',
      p: 'padding',
      px: 'padding-inline',
      py: 'padding-block',
      m: 'margin',
      mt: 'margin-top',
      mb: 'margin-bottom',
      gap: 'gap',
      rounded: 'border-radius',
      bg: 'background-color',
      text: /^#|rgb|hsl/i.test(val) ? 'color' : 'font-size',
      border: /^#|rgb|hsl/i.test(val) ? 'border-color' : 'border-width',
      'grid-cols': 'grid-template-columns',
      z: 'z-index',
    };
    const cssProp = map[propKey];
    if (cssProp) {
      const color = /^#[0-9a-f]{3,8}$/i.test(val) ? val : '';
      return {
        cls: raw,
        css: `${variants ? `/* ${variants} */\n` : ''}${cssProp}: ${val.replace(/_/g, ' ')};`,
        category: 'arbitrary',
        color,
      };
    }
  }
  return null;
}

/**
 * Returns ranked Tailwind CSS IntelliSense completions for the current token prefix.
 */
export function getTailwindCompletions(prefix = '', limit = 36) {
  const raw = String(prefix || '');
  const { variants, utility } = splitTailwindVariants(raw);
  const q = utility.toLowerCase();
  const results = [];

  // Suggest variant prefixes when user hasn't typed a colon yet or matches a variant
  if (!variants || q.length <= 3) {
    for (const v of TAILWIND_VARIANTS) {
      if (!q || v.prefix.startsWith(q)) {
        results.push({
          label: `${variants}${v.prefix}`,
          type: 'keyword',
          detail: v.css,
          info: `Tailwind variant: ${v.css}`,
          color: '',
          boost: v.prefix.startsWith(q) && q ? 2 : -1,
        });
      }
    }
  }

  for (const item of TAILWIND_LIST) {
    if (!q) {
      results.push({
        label: `${variants}${item.cls}`,
        type: item.color ? 'constant' : 'class',
        detail: item.css,
        info: `${variants ? `${variants} → ` : ''}${item.css}`,
        color: item.color,
        boost: 0,
      });
      continue;
    }
    const clsLower = item.cls.toLowerCase();
    if (clsLower === q) {
      results.push({
        label: `${variants}${item.cls}`,
        type: item.color ? 'constant' : 'class',
        detail: item.css,
        info: `${variants ? `${variants} → ` : ''}${item.css}`,
        color: item.color,
        boost: 99,
      });
    } else if (clsLower.startsWith(q)) {
      results.push({
        label: `${variants}${item.cls}`,
        type: item.color ? 'constant' : 'class',
        detail: item.css,
        info: `${variants ? `${variants} → ` : ''}${item.css}`,
        color: item.color,
        boost: 40 - Math.min(20, clsLower.length - q.length),
      });
    } else if (clsLower.includes(q)) {
      results.push({
        label: `${variants}${item.cls}`,
        type: item.color ? 'constant' : 'class',
        detail: item.css,
        info: `${variants ? `${variants} → ` : ''}${item.css}`,
        color: item.color,
        boost: 10,
      });
    }
  }

  results.sort((a, b) => (b.boost - a.boost) || a.label.localeCompare(b.label));
  return results.slice(0, limit);
}

export const TRENDGR_SDK_COMPLETIONS = [
  { label: 'mountReact', type: 'method', detail: '(selector, Component, opts?)', info: 'Mounts a live React component before, after, or inside any DOM selector.', apply: "mountReact('h1', MyWidget, { position: 'after' })" },
  { label: 'unmountAllReact', type: 'method', detail: '() => void', info: 'Unmounts all dynamically mounted TrendGr React widgets.' },
  { label: 'registerSlot', type: 'method', detail: '(slotName, id, Component)', info: 'Registers a live React component into a storefront PluginSlot (e.g. store.top, store.bottom, home.hero).' },
  { label: 'unregisterSlot', type: 'method', detail: '(slotName, id)', info: 'Removes a dynamically registered PluginSlot component.' },
  { label: 'loadJQuery', type: 'method', detail: '() => Promise<jQuery>', info: 'Returns the bundled jQuery instance ($) for live DOM scripting.' },
  { label: 'React', type: 'namespace', detail: 'React 18', info: 'Bundled React runtime (useState, useEffect, createElement, useMemo).' },
  { label: 'events', type: 'property', detail: '{ on, off, emit }', info: 'Global Trend Gr event bus for plugin & script communication.' },
  { label: 'api', type: 'property', detail: 'AxiosInstance', info: 'Pre-configured Trend Gr API client with baseURL and auth headers.' },
  { label: 'formatPrice', type: 'method', detail: '(eurAmount) => string', info: 'Formats an EUR price in the shopper’s active currency.' },
  { label: 'getImageUrl', type: 'method', detail: '(path) => string', info: 'Resolves storefront media/upload image paths.' },
  { label: 'select', type: 'method', detail: '(selector) => Element | null', info: 'Shorthand for document.querySelector(selector).' },
  { label: 'selectAll', type: 'method', detail: '(selector) => Element[]', info: 'Returns an array of all matching elements.' },
];

export const REACT_HOOK_COMPLETIONS = [
  { label: 'useState', type: 'function', detail: 'React Hook', info: 'const [state, setState] = React.useState(initialValue)', apply: 'useState(false)' },
  { label: 'useEffect', type: 'function', detail: 'React Hook', info: 'Runs a side effect after render with cleanup.', apply: 'useEffect(() => {\n  \n  return () => {};\n}, [])' },
  { label: 'useMemo', type: 'function', detail: 'React Hook', info: 'Memoizes a computed value between renders.', apply: 'useMemo(() => value, [])' },
  { label: 'useCallback', type: 'function', detail: 'React Hook', info: 'Memoizes an event handler callback.', apply: 'useCallback(() => {}, [])' },
  { label: 'useRef', type: 'function', detail: 'React Hook', info: 'Creates a mutable ref object persisting across renders.', apply: 'useRef(null)' },
  { label: 'createElement', type: 'function', detail: '(type, props, ...children)', info: 'Creates a React element without JSX transpilation.', apply: "createElement('div', { className: 'rounded-xl p-4 bg-white' }, 'Hello')" },
  { label: 'Fragment', type: 'class', detail: 'React.Fragment', info: 'Groups multiple elements without adding an extra DOM node.' },
];

export const JQUERY_COMPLETIONS = [
  { label: 'addClass', type: 'method', detail: '(className)', info: 'Adds one or more Tailwind/CSS classes to matched elements.' },
  { label: 'removeClass', type: 'method', detail: '(className)', info: 'Removes one or more classes from matched elements.' },
  { label: 'toggleClass', type: 'method', detail: '(className)', info: 'Toggles classes on matched elements.' },
  { label: 'css', type: 'method', detail: '(props | name, val)', info: 'Sets or reads computed inline CSS styles.' },
  { label: 'text', type: 'method', detail: '(value?)', info: 'Safely gets or sets plain text content (XSS-safe).' },
  { label: 'attr', type: 'method', detail: '(name, value?)', info: 'Gets or sets an HTML attribute.' },
  { label: 'on', type: 'method', detail: '(event, handler)', info: 'Attaches a delegated or direct event listener.' },
  { label: 'off', type: 'method', detail: '(event)', info: 'Removes previously attached event listeners.' },
  { label: 'fadeIn', type: 'method', detail: '(duration?)', info: 'Smoothly fades matched elements in.' },
  { label: 'fadeOut', type: 'method', detail: '(duration?)', info: 'Smoothly fades matched elements out.' },
  { label: 'slideToggle', type: 'method', detail: '(duration?)', info: 'Animates height to show/hide matched elements.' },
  { label: 'animate', type: 'method', detail: '(props, duration?)', info: 'Performs custom jQuery CSS property animations.' },
  { label: 'insertAfter', type: 'method', detail: '(target)', info: 'Inserts new elements immediately after the target.' },
  { label: 'insertBefore', type: 'method', detail: '(target)', info: 'Inserts new elements immediately before the target.' },
  { label: 'find', type: 'method', detail: '(selector)', info: 'Finds descendant elements matching the CSS selector.' },
  { label: 'closest', type: 'method', detail: '(selector)', info: 'Finds the nearest ancestor matching the CSS selector.' },
];

export const JS_REACT_GLOBAL_SNIPPETS = [
  { label: 'TrendGr', type: 'namespace', detail: 'window.TrendGr SDK', info: 'Global Trend Gr storefront developer SDK (React, mountReact, registerSlot, loadJQuery, api, events).' },
  { label: 'React', type: 'namespace', detail: 'React 18 Runtime', info: 'React runtime with hooks and createElement.' },
  { label: '$', type: 'function', detail: 'jQuery(selector)', info: 'Bundled jQuery function for fast DOM selection, styling, and animation.' },
  { label: 'target', type: 'variable', detail: 'Element | null', info: 'The live DOM element matching the script’s Easy Target Selector.' },
  { label: 'selector', type: 'variable', detail: 'string', info: 'The CSS selector bound to this script.' },
  { label: 'document.querySelector', type: 'method', detail: '(selector)', info: 'Selects the first DOM element matching a CSS selector.' },
  { label: 'document.querySelectorAll', type: 'method', detail: '(selector)', info: 'Selects all DOM elements matching a CSS selector.' },
  { label: 'className', type: 'property', detail: 'JSX Tailwind Prop', info: 'React class attribute supporting Tailwind CSS IntelliSense.', apply: 'className=""' },
  { label: 'onClick', type: 'property', detail: 'React Event Prop', info: 'Click event handler prop.', apply: 'onClick={() => {}}' },
  { label: 'rfc (React Widget Snippet)', type: 'snippet', detail: 'TrendGr React Component', info: 'Inserts a complete interactive React + Tailwind component mounted via TrendGr.mountReact.', apply: `const { React, mountReact } = TrendGr;\nfunction CustomWidget() {\n  const [active, setActive] = React.useState(false);\n  return React.createElement(\n    'div',\n    { className: 'mt-3 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm' },\n    React.createElement('span', { className: 'text-sm font-semibold text-slate-900' }, active ? 'Activated!' : 'Custom Trend Gr Widget'),\n    React.createElement(\n      'button',\n      { type: 'button', onClick: () => setActive((v) => !v), className: 'rounded-xl bg-primary-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-primary-700' },\n      active ? 'Reset' : 'Try Action'\n    )\n  );\n}\nmountReact(selector || 'h1', CustomWidget, { position: 'after' });` },
];

/**
 * Context-aware JS / React / jQuery / TrendGr SDK completions for a line prefix.
 */
export function getJsReactCompletions(beforeText = '', tokenPrefix = '') {
  const q = String(tokenPrefix || '').toLowerCase();
  const filter = (list) => list.filter((item) => !q || item.label.toLowerCase().includes(q));

  if (/TrendGr\.\w*$/.test(beforeText)) {
    return filter(TRENDGR_SDK_COMPLETIONS);
  }
  if (/React\.\w*$/.test(beforeText)) {
    return filter(REACT_HOOK_COMPLETIONS);
  }
  if (/(\$\([^)]*\)|\$[a-zA-Z_]\w*)\.\w*$/.test(beforeText)) {
    return filter(JQUERY_COMPLETIONS);
  }
  return filter([
    ...JS_REACT_GLOBAL_SNIPPETS,
    ...REACT_HOOK_COMPLETIONS,
  ]);
}

/**
 * Detects whether the cursor position inside JS/JSX/HTML/CSS is inside a Tailwind class string.
 */
export function isInsideTailwindClassContext(textBeforeCursor = '', language = 'jsx') {
  if (language === 'tailwind') return true;
  if (language === 'css') {
    return /@apply\s+[^;{}]*$/.test(textBeforeCursor);
  }
  // Matches className="...", className='...', className={`...`}, class="...", addClass('...'), classList.add('...')
  return /(?:className|class)\s*[:=]\s*(?:\{\s*)?["'`][^"'`]*$/.test(textBeforeCursor)
    || /(?:addClass|removeClass|toggleClass|classList\.(?:add|remove|toggle))\(\s*["'`][^"'`]*$/.test(textBeforeCursor);
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

/**
 * Serializes a live DOM element (or full <main> section) into clean, readable React + Tailwind JSX.
 * Strips Visual Editor overlay chrome so the output reflects only real storefront code.
 */
export function serializeElementToJsx(el, options = {}) {
  const { maxDepth = 5, maxNodes = 90 } = options;
  if (!el || el.nodeType !== 1) return '// Select any element on the page to inspect its React + Tailwind JSX.';

  let nodeCount = 0;

  function formatNode(node, depth) {
    if (!node || nodeCount >= maxNodes) return '';
    if (node.nodeType === 3) {
      const text = String(node.textContent || '').replace(/\s+/g, ' ').trim();
      return text ? `${'  '.repeat(depth)}${text}` : '';
    }
    if (node.nodeType !== 1) return '';
    if (node.getAttribute?.('data-ve-chrome') === '1' || node.getAttribute?.('data-ve-dock') === '1') {
      return '';
    }

    nodeCount += 1;
    const tag = String(node.tagName || 'div').toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'noscript') return '';

    const indent = '  '.repeat(depth);
    const attrs = [];
    const attrNames = ['id', 'class', 'href', 'src', 'alt', 'type', 'aria-label', 'role', 'data-testid'];
    for (const name of attrNames) {
      const val = node.getAttribute?.(name);
      if (val == null || val === '') continue;
      const jsxName = name === 'class' ? 'className' : name;
      const cleaned = String(val).replace(/\s+/g, ' ').trim();
      const clipped = cleaned.length > 160 ? `${cleaned.slice(0, 157)}...` : cleaned;
      attrs.push(`${jsxName}=${JSON.stringify(clipped)}`);
    }

    const attrStr = attrs.length ? ` ${attrs.join(' ')}` : '';
    if (VOID_TAGS.has(tag)) {
      return `${indent}<${tag}${attrStr} />`;
    }
    if (tag === 'svg') {
      return `${indent}<svg${attrStr}>{/* SVG icon */}</svg>`;
    }

    if (depth >= maxDepth) {
      const collectText = (n) => {
        if (!n) return [];
        if (n.nodeType === 3) {
          const t = String(n.textContent || '').replace(/\s+/g, ' ').trim();
          return t ? [t] : [];
        }
        if (n.nodeType === 1) {
          return Array.from(n.childNodes || []).flatMap(collectText);
        }
        return [];
      };
      const text = collectText(node).join(' ');
      const summary = text ? text.slice(0, 72) + (text.length > 72 ? '…' : '') : '{/* ... */}';
      return `${indent}<${tag}${attrStr}>${summary}</${tag}>`;
    }

    const children = Array.from(node.childNodes || [])
      .map((child) => formatNode(child, depth + 1))
      .filter(Boolean);

    if (children.length === 0) {
      return `${indent}<${tag}${attrStr} />`;
    }
    if (children.length === 1 && !children[0].includes('\n') && children[0].trim().length < 72) {
      return `${indent}<${tag}${attrStr}>${children[0].trim()}</${tag}>`;
    }
    return `${indent}<${tag}${attrStr}>\n${children.join('\n')}\n${indent}</${tag}>`;
  }

  const jsx = formatNode(el, 0);
  if (!jsx) return '// Empty element';
  const truncatedNote = nodeCount >= maxNodes ? '\n{/* ... truncated for fast live preview ... */}' : '';
  return `${jsx}${truncatedNote}`;
}
