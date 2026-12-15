import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSectionAutoSlide,
  getSliderIntervalMs,
  computeNextScrollLeft,
} from './sliderConfig.js';

test('auto-slides Best Sellers by default while other sections stay manual', () => {
  assert.equal(isSectionAutoSlide(undefined, 'bestSellers'), true);
  assert.equal(isSectionAutoSlide({}, 'bestSellers'), true);
  assert.equal(isSectionAutoSlide({}, 'newArrivals'), false);
  assert.equal(isSectionAutoSlide({}, 'products'), false);
  assert.equal(isSectionAutoSlide({}, 'bogo'), false);
  assert.equal(isSectionAutoSlide({}, 'flashDeals'), false);
});

test('respects admin-configured autoSlideSections for any homepage section', () => {
  const home = { autoSlideSections: ['bestSellers', 'newArrivals', 'bogo'] };
  assert.equal(isSectionAutoSlide(home, 'bestSellers'), true);
  assert.equal(isSectionAutoSlide(home, 'newArrivals'), true);
  assert.equal(isSectionAutoSlide(home, 'bogo'), true);
  assert.equal(isSectionAutoSlide(home, 'products'), false);

  // Admin can even disable all auto-sliding
  assert.equal(isSectionAutoSlide({ autoSlideSections: [] }, 'bestSellers'), false);
});

test('clamps slider interval to 2..15 seconds and converts to milliseconds', () => {
  assert.equal(getSliderIntervalMs(undefined), 4000);
  assert.equal(getSliderIntervalMs({ sliderInterval: 1 }), 2000);
  assert.equal(getSliderIntervalMs({ sliderInterval: 6 }), 6000);
  assert.equal(getSliderIntervalMs({ sliderInterval: 30 }), 15000);
});

test('computes smooth forward steps and wraps cleanly back to 0 in LTR and RTL', () => {
  assert.equal(
    computeNextScrollLeft({ scrollLeft: 0, clientWidth: 400, scrollWidth: 1000, stepWidth: 200, isRtl: false }),
    200,
  );
  // Near the end -> wrap to 0
  assert.equal(
    computeNextScrollLeft({ scrollLeft: 590, clientWidth: 400, scrollWidth: 1000, stepWidth: 200, isRtl: false }),
    0,
  );
  // RTL moves negatively
  assert.equal(
    computeNextScrollLeft({ scrollLeft: 0, clientWidth: 400, scrollWidth: 1000, stepWidth: 200, isRtl: true }),
    -200,
  );
  // RTL near end wraps to 0
  assert.equal(
    computeNextScrollLeft({ scrollLeft: -595, clientWidth: 400, scrollWidth: 1000, stepWidth: 200, isRtl: true }),
    0,
  );
});
