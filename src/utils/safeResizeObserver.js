/**
 * Schedules a ResizeObserver callback safely on the next animation frame
 * (coalescing rapid bursts and cancelling on cleanup) so state or layout updates
 * never trigger Chrome's "ResizeObserver loop completed with undelivered notifications."
 */
export function observeResize(element, callback) {
  if (!element || typeof callback !== 'function' || typeof ResizeObserver === 'undefined') {
    return () => {};
  }

  let frameId = null;
  let lastEntries = null;
  let disconnected = false;

  const schedule = typeof requestAnimationFrame === 'function'
    ? (fn) => requestAnimationFrame(fn)
    : (fn) => setTimeout(fn, 0);

  const cancel = typeof cancelAnimationFrame === 'function'
    ? (id) => cancelAnimationFrame(id)
    : (id) => clearTimeout(id);

  const observer = new ResizeObserver((entries) => {
    lastEntries = entries;
    if (frameId !== null) return;
    frameId = schedule(() => {
      frameId = null;
      if (!disconnected && lastEntries) {
        callback(lastEntries);
      }
    });
  });

  observer.observe(element);

  return () => {
    disconnected = true;
    if (frameId !== null) {
      cancel(frameId);
      frameId = null;
    }
    observer.disconnect();
  };
}
