import test from 'node:test';
import assert from 'node:assert/strict';
import { isRemoteApiUrl, normalizeApiUrl, resolveApiUrl } from './apiBase.js';

test('normalizes trailing slashes and /api suffix', () => {
  assert.equal(normalizeApiUrl('https://www.trend-gr.de/api/'), 'https://www.trend-gr.de');
  assert.equal(normalizeApiUrl('https://www.trend-gr.de/'), 'https://www.trend-gr.de');
  assert.equal(normalizeApiUrl(''), 'http://localhost:3000');
});

test('uses same-origin proxy path for remote APIs in dev and AI Studio preview hosts', () => {
  assert.equal(isRemoteApiUrl('https://www.trend-gr.de'), true);
  assert.equal(isRemoteApiUrl('http://localhost:3000'), false);
  assert.equal(
    resolveApiUrl({ envApiUrl: 'https://www.trend-gr.de', isDev: true, hostname: 'localhost' }),
    '',
  );
  assert.equal(
    resolveApiUrl({
      envApiUrl: 'https://www.trend-gr.de',
      isDev: false,
      hostname: 'ais-pre-abc.europe-west2.run.app',
    }),
    '',
  );
});

test('keeps explicit remote API URL on production storefront domains', () => {
  assert.equal(
    resolveApiUrl({ envApiUrl: 'https://www.trend-gr.de', isDev: false, hostname: 'trend-gr.de' }),
    'https://www.trend-gr.de',
  );
});
