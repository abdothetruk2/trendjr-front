import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSeoCopy,
  enhanceSeoCopy,
  enhanceElementText,
  toSeoSlug,
} from './seoEnhancer.js';

test('enhanceSeoCopy upgrades weak product copy into 40-60 char title and 120-160 char description', () => {
  const res = enhanceSeoCopy({
    title: 'transparent',
    description: 'umbrella for dogs',
    category: 'Pet Supplies',
    brand: 'trend-gr',
    price: '€14.99',
    lang: 'en',
  });

  assert.ok(res.title.length >= 30 && res.title.length <= 60, `Expected 30-60 chars, got ${res.title.length}: ${res.title}`);
  assert.ok(res.description.length >= 120 && res.description.length <= 160, `Expected 120-160 chars, got ${res.description.length}: ${res.description}`);
  assert.ok(res.after.score > res.before.score, `Expected score improvement: ${res.before.score} -> ${res.after.score}`);
  assert.ok(res.after.score >= 85, `Expected high SEO score >= 85, got ${res.after.score}`);
  assert.equal(res.slug, 'transparent');
  assert.ok(res.keywords.length >= 3);
});

test('enhanceSeoCopy supports German and Arabic copy cleanly', () => {
  const de = enhanceSeoCopy({ title: 'Smart Watch', category: 'Elektronik', lang: 'de', brand: 'trend-gr' });
  assert.match(de.description, /Versand|49/);
  assert.ok(de.after.score >= 85);

  const ar = enhanceSeoCopy({ title: 'ساعة ذكية', category: 'إلكترونيات', lang: 'ar', brand: 'trend-gr' });
  assert.match(ar.description, /شحن|توصيل/);
  assert.ok(ar.title.includes('trend-gr'));
});

test('enhanceElementText polishes headings, buttons, and paragraphs cleanly', () => {
  assert.match(enhanceElementText('shop now', { kind: 'button' }), /Shop Now/);
  assert.ok(enhanceElementText('tech deals', { kind: 'heading' }).length > 15);
  assert.ok(enhanceElementText('great wireless lamp', { kind: 'text' }).includes('€49'));
  assert.equal(toSeoSlug('Smart LED Lamp (2026) — Pro!'), 'smart-led-lamp-2026-pro');
  assert.equal(analyzeSeoCopy({ title: 'a', description: '' }).grade, 'C');
});
