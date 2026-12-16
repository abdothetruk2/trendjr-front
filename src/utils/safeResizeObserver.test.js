import test from 'node:test';
import assert from 'node:assert/strict';
import { observeResize } from './safeResizeObserver.js';

test('observeResize coalesces burst notifications into one rAF tick and cleans up cleanly', () => {
  const originalRO = globalThis.ResizeObserver;
  const originalRAF = globalThis.requestAnimationFrame;
  const originalCAF = globalThis.cancelAnimationFrame;

  let roCallback = null;
  let disconnected = false;
  const queuedFrames = new Map();
  let nextId = 1;

  globalThis.ResizeObserver = class MockResizeObserver {
    constructor(cb) {
      roCallback = cb;
    }
    observe() {}
    disconnect() {
      disconnected = true;
    }
  };
  globalThis.requestAnimationFrame = (fn) => {
    const id = nextId++;
    queuedFrames.set(id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => {
    queuedFrames.delete(id);
  };

  try {
    const calls = [];
    const el = {};
    const stop = observeResize(el, (entries) => calls.push(entries));

    // Fire 3 synchronous resize events in one frame -> should coalesce to 1 call with latest entry
    roCallback([{ contentRect: { width: 320 } }]);
    roCallback([{ contentRect: { width: 360 } }]);
    roCallback([{ contentRect: { width: 390 } }]);
    assert.equal(calls.length, 0);
    assert.equal(queuedFrames.size, 1);

    for (const fn of queuedFrames.values()) fn();
    queuedFrames.clear();
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0].contentRect.width, 390);

    // Trigger another notification then clean up before rAF fires -> callback must not run
    roCallback([{ contentRect: { width: 420 } }]);
    stop();
    assert.equal(disconnected, true);
    assert.equal(queuedFrames.size, 0);
  } finally {
    globalThis.ResizeObserver = originalRO;
    globalThis.requestAnimationFrame = originalRAF;
    globalThis.cancelAnimationFrame = originalCAF;
  }
});

test('observeResize is a safe no-op when element is missing or ResizeObserver is unavailable', () => {
  const stop = observeResize(null, () => {});
  assert.equal(typeof stop, 'function');
  stop();
});
