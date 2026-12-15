import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAILWIND_CATALOG,
  getJsReactCompletions,
  getTailwindCompletions,
  isInsideTailwindClassContext,
  lookupTailwindCss,
  serializeElementToJsx,
} from './codeIntelligence.js';

test('TAILWIND_CATALOG provides rich utilities with exact CSS and color swatches', () => {
  assert.ok(TAILWIND_CATALOG.size >= 400);
  const bg = lookupTailwindCss('bg-primary-600');
  assert.equal(bg.color, '#4e0d6c');
  assert.match(bg.css, /background-color:\s*#4e0d6c/);

  const variant = lookupTailwindCss('md:hover:rounded-2xl');
  assert.ok(variant);
  assert.match(variant.css, /border-radius:\s*1rem/);

  const arbitrary = lookupTailwindCss('w-[340px]');
  assert.ok(arbitrary);
  assert.match(arbitrary.css, /width:\s*340px/);
});

test('getTailwindCompletions supports variant prefixes and ranks exact/prefix matches first', () => {
  const hits = getTailwindCompletions('hover:bg-primary');
  assert.ok(hits.length > 0);
  assert.ok(hits.some((h) => h.label === 'hover:bg-primary-600' && h.color === '#4e0d6c'));

  const flexHits = getTailwindCompletions('flex');
  assert.equal(flexHits[0].label, 'flex');
});

test('isInsideTailwindClassContext detects JSX className, HTML class, jQuery addClass, and CSS @apply', () => {
  assert.equal(isInsideTailwindClassContext('<div className="flex bg-pr', 'jsx'), true);
  assert.equal(isInsideTailwindClassContext("$('.hero').addClass('rounded-", 'jsx'), true);
  assert.equal(isInsideTailwindClassContext('.card { @apply flex gap-', 'css'), true);
  assert.equal(isInsideTailwindClassContext('const count = 42;', 'jsx'), false);
});

test('getJsReactCompletions surfaces TrendGr SDK, React hooks, and jQuery methods by context', () => {
  const sdk = getJsReactCompletions('TrendGr.mou', 'mou');
  assert.ok(sdk.some((c) => c.label === 'mountReact'));

  const react = getJsReactCompletions('React.useS', 'useS');
  assert.ok(react.some((c) => c.label === 'useState'));

  const jq = getJsReactCompletions("$('.card').add", 'add');
  assert.ok(jq.some((c) => c.label === 'addClass'));
});

test('serializeElementToJsx converts DOM tree into clean React JSX and skips Visual Editor chrome', () => {
  const mockEl = {
    nodeType: 1,
    tagName: 'SECTION',
    getAttribute: (name) => (name === 'class' ? 'container-page py-8' : name === 'id' ? 'hero' : null),
    childNodes: [
      {
        nodeType: 1,
        tagName: 'H1',
        getAttribute: (name) => (name === 'class' ? 'text-3xl font-bold' : null),
        childNodes: [{ nodeType: 3, textContent: 'Shop Trend Gr' }],
      },
      {
        nodeType: 1,
        tagName: 'DIV',
        getAttribute: (name) => (name === 'data-ve-chrome' ? '1' : null),
        childNodes: [{ nodeType: 3, textContent: 'Overlay should be stripped' }],
      },
    ],
  };

  const jsx = serializeElementToJsx(mockEl);
  assert.match(jsx, /<section id="hero" className="container-page py-8">/);
  assert.match(jsx, /<h1 className="text-3xl font-bold">Shop Trend Gr<\/h1>/);
  assert.doesNotMatch(jsx, /Overlay should be stripped/);
});
