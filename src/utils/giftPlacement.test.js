import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getGiftPlacement,
  showGiftInCheckout,
  showGiftAfterCheckout,
} from './giftPlacement.js';

test('defaults gift placement to checkout when unset or invalid', () => {
  assert.equal(getGiftPlacement(undefined), 'checkout');
  assert.equal(getGiftPlacement({ gifts: {} }), 'checkout');
  assert.equal(getGiftPlacement({ gifts: { placement: 'unknown' } }), 'checkout');
  assert.equal(showGiftInCheckout({ gifts: { enabled: true } }), true);
  assert.equal(showGiftAfterCheckout({ gifts: { enabled: true } }), false);
});

test('switches cleanly to after_checkout when configured by admin', () => {
  const settings = { gifts: { enabled: true, placement: 'after_checkout' } };
  assert.equal(getGiftPlacement(settings), 'after_checkout');
  assert.equal(showGiftInCheckout(settings), false);
  assert.equal(showGiftAfterCheckout(settings), true);
});

test('hides gift UI in both places when gifts are disabled', () => {
  const disabledCheckout = { gifts: { enabled: false, placement: 'checkout' } };
  const disabledAfter = { gifts: { enabled: false, placement: 'after_checkout' } };
  assert.equal(showGiftInCheckout(disabledCheckout), false);
  assert.equal(showGiftAfterCheckout(disabledCheckout), false);
  assert.equal(showGiftInCheckout(disabledAfter), false);
  assert.equal(showGiftAfterCheckout(disabledAfter), false);
});
