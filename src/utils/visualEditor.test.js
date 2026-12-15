import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeUrl,
  sanitizeSelector,
  buildVisualEditorCss,
  createCustomBlock,
  createLiveScript,
  normalizeVisualState,
  routeMatches,
} from './visualEditor.js';

test('sanitizeUrl allows safe storefront and https URLs and blocks javascript/data schemes', () => {
  assert.equal(sanitizeUrl('/shop?sort=popular'), '/shop?sort=popular');
  assert.equal(sanitizeUrl('https://trend-gr.de/offers'), 'https://trend-gr.de/offers');
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeUrl('//evil.com/phish'), '');
});

test('sanitizeSelector rejects injection characters while keeping valid CSS selectors', () => {
  assert.equal(sanitizeSelector('main > h1.hero-title:nth-of-type(1)'), 'main > h1.hero-title:nth-of-type(1)');
  assert.equal(sanitizeSelector('h1 { color: red; }'), '');
  assert.equal(sanitizeSelector('h1; body'), '');
});

test('buildVisualEditorCss compiles sizing, styling, and keyframe animations for matching routes', () => {
  const state = normalizeVisualState({
    enabled: true,
    overrides: {
      'main > h1': {
        fontSize: '42px',
        color: '#4e0d6c',
        animation: 'slide-up',
        animDuration: 0.8,
        animDelay: 0.1,
        animLoop: false,
        route: '/',
      },
      '.shop-only': {
        bgColor: '#ffffff',
        route: '/shop',
      },
    },
  });

  const homeCss = buildVisualEditorCss(state, '/');
  assert.match(homeCss, /@keyframes ve-slide-up/);
  assert.match(homeCss, /main > h1 \{[^}]*font-size: 42px !important;/);
  assert.match(homeCss, /animation: ve-slide-up 0\.8s ease-out 0\.1s 1 both !important;/);
  assert.doesNotMatch(homeCss, /\.shop-only/);

  const shopCss = buildVisualEditorCss(state, '/shop');
  assert.match(shopCss, /\.shop-only \{[^}]*background-color: #ffffff !important;/);
});

test('createCustomBlock and createLiveScript generate well-formed defaults', () => {
  const btn = createCustomBlock('button', '#hero-cta', 'after');
  assert.equal(btn.type, 'button');
  assert.equal(btn.anchorSelector, '#hero-cta');
  assert.equal(btn.href, '/offers');

  const reactScript = createLiveScript({ engine: 'react', selector: 'main > h1' });
  assert.equal(reactScript.engine, 'react');
  assert.match(reactScript.code, /mountReact/);
  assert.equal(routeMatches('/product/*', '/product/12/smart-watch'), true);
  assert.equal(routeMatches('/shop', '/product/12'), false);
});

test('normalizeVisualState sanitizes Tailwind className overrides and customCss safely', () => {
  const norm = normalizeVisualState({
    enabled: true,
    overrides: {
      'main > h1': {
        className: 'text-3xl hover:text-primary-600 md:px-6 <script>alert(1)</script>',
        route: '/',
      },
    },
    customCss: '.hero { border-radius: 20px; } </style><script>alert(1)</script>',
  });
  assert.equal(norm.overrides['main > h1'].className, 'text-3xl hover:text-primary-600 md:px-6');
  assert.doesNotMatch(norm.customCss, /<\/style>/i);
  assert.doesNotMatch(norm.customCss, /<script>/i);

  const css = buildVisualEditorCss(norm, '/');
  assert.match(css, /\.hero \{ border-radius: 20px; \}/);
});

