import test from 'node:test';
import assert from 'node:assert/strict';
import { getCurrencySymbol, normalizeCurrencyCode } from './currencyCode.js';

test('normalizes common currency names and symbols to ISO-4217 codes', () => {
  assert.equal(normalizeCurrencyCode('euro'), 'EUR');
  assert.equal(normalizeCurrencyCode(' Euros '), 'EUR');
  assert.equal(normalizeCurrencyCode('€'), 'EUR');
  assert.equal(normalizeCurrencyCode('dollar'), 'USD');
  assert.equal(normalizeCurrencyCode('usd'), 'USD');
  assert.equal(normalizeCurrencyCode('GBP'), 'GBP');
});

test('falls back safely on empty or invalid currency values', () => {
  assert.equal(normalizeCurrencyCode(''), 'EUR');
  assert.equal(normalizeCurrencyCode(undefined), 'EUR');
  assert.equal(normalizeCurrencyCode('not-a-currency'), 'EUR');
  assert.equal(normalizeCurrencyCode('123', 'USD'), 'USD');
});

test('returns currency symbol without throwing even for invalid inputs', () => {
  assert.equal(getCurrencySymbol('en-US', 'euro'), '€');
  assert.equal(getCurrencySymbol('en-US', 'USD'), '$');
  assert.equal(getCurrencySymbol('en-US', 'invalid-code'), '€');
});
