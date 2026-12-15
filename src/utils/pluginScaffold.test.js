import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizePluginSlug,
  generateFrontendPluginCode,
  generateBackendPluginCode,
  generateRuntimePluginSnippet,
} from './pluginScaffold.js';

test('sanitizePluginSlug enforces safe lowercase slug format', () => {
  assert.equal(sanitizePluginSlug('My Flash Banner!!'), 'my-flash-banner');
  assert.equal(sanitizePluginSlug('***'), 'custom-feature');
});

test('plugin generators emit valid React, Node.js, and runtime TrendGr SDK snippets', () => {
  const fe = generateFrontendPluginCode({ name: 'vip-banner', title: 'VIP Banner', slot: 'product.afterBuy', withAdminPage: true, withRoute: true });
  assert.match(fe, /definePlugin/);
  assert.match(fe, /'product\.afterBuy': StoreWidget/);
  assert.match(fe, /path: '\/vip-banner'/);

  const be = generateBackendPluginCode({ name: 'vip-banner', title: 'VIP Banner' });
  assert.match(be, /api\.router\.get/);
  assert.match(be, /api\.adminRouter\.post/);

  const rt = generateRuntimePluginSnippet({ name: 'vip-banner', slot: 'store.top' });
  assert.match(rt, /window\.TrendGr/);
  assert.match(rt, /registerSlot\('store\.top', 'vip-banner'/);
});
