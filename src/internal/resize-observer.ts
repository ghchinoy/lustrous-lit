type ResizeCallback = (entry: ResizeObserverEntry) => void;

const targetCallbacks = new WeakMap<Element, Set<ResizeCallback>>();
let sharedObserver: ResizeObserver | null = null;
let observedCount = 0;

function ensureSharedObserver(): ResizeObserver | null {
  if (typeof ResizeObserver === "undefined") return null;
  if (!sharedObserver) {
    sharedObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const callbacks = targetCallbacks.get(entry.target);
        if (!callbacks) continue;
        for (const cb of [...callbacks]) {
          cb(entry);
        }
      }
    });
  }
  return sharedObserver;
}

/**
 * Observes `target` using a single shared module-level `ResizeObserver` and returns
 * an idempotent cleanup function. Safely no-ops in SSR environments.
 */
export function observeResize(target: Element, callback: ResizeCallback): () => void {
  const observer = ensureSharedObserver();
  if (!observer) return () => {};

  let callbacks = targetCallbacks.get(target);
  if (!callbacks) {
    callbacks = new Set();
    targetCallbacks.set(target, callbacks);
    observer.observe(target);
    observedCount += 1;
  }
  callbacks.add(callback);

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    const set = targetCallbacks.get(target);
    if (!set) return;
    set.delete(callback);
    if (set.size === 0) {
      targetCallbacks.delete(target);
      sharedObserver?.unobserve(target);
      observedCount = Math.max(0, observedCount - 1);
      if (observedCount === 0 && sharedObserver) {
        sharedObserver.disconnect();
        sharedObserver = null;
      }
    }
  };
}
