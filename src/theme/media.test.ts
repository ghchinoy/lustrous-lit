import type { ReactiveController, ReactiveControllerHost } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LustrousMediaController, LustrousViewportController } from "./media.js";

interface FakeMql {
  media: string;
  matches: boolean;
  listeners: Set<(e: MediaQueryListEvent) => void>;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  dispatch(matches: boolean): void;
}

function createMockMatchMedia(initial: Record<string, boolean> = {}) {
  const lists = new Map<string, FakeMql>();
  const matchMedia = vi.fn((query: string): MediaQueryList => {
    const listeners = new Set<(e: MediaQueryListEvent) => void>();
    const mql: FakeMql = {
      media: query,
      matches: initial[query] ?? false,
      listeners,
      addEventListener: vi.fn((type: string, cb: (e: MediaQueryListEvent) => void) => {
        if (type === "change") listeners.add(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: (e: MediaQueryListEvent) => void) => {
        if (type === "change") listeners.delete(cb);
      }),
      dispatch(next: boolean) {
        mql.matches = next;
        const event = { matches: next, media: query } as MediaQueryListEvent;
        for (const cb of [...listeners]) cb(event);
      },
    };
    lists.set(query, mql);
    return mql as unknown as MediaQueryList;
  });
  return { matchMedia, lists };
}

function createHost() {
  const controllers: ReactiveController[] = [];
  const requestUpdate = vi.fn();
  const host: ReactiveControllerHost = {
    addController: (c) => controllers.push(c),
    removeController: (c) => {
      const i = controllers.indexOf(c);
      if (i >= 0) controllers.splice(i, 1);
    },
    requestUpdate,
    updateComplete: Promise.resolve(true),
  };
  return {
    host,
    requestUpdate,
    connect: () => controllers.forEach((c) => c.hostConnected?.()),
    disconnect: () => controllers.forEach((c) => c.hostDisconnected?.()),
  };
}

describe("LustrousMediaController listener pooling", () => {
  const originalMatchMedia = globalThis.matchMedia;

  afterEach(() => {
    Object.defineProperty(globalThis, "matchMedia", { value: originalMatchMedia, configurable: true, writable: true });
  });

  it("shares one MediaQueryList and listener per query and fans out updates", () => {
    const query = "(max-width: 768px)";
    const mock = createMockMatchMedia({ [query]: false });
    Object.defineProperty(globalThis, "matchMedia", { value: mock.matchMedia, configurable: true, writable: true });

    const a = createHost();
    const ctrlA = new LustrousMediaController(a.host, "mobile");
    // Constructor reads match state without attaching a listener (SSR/GC-safe).
    expect(ctrlA.matches).toBe(false);
    expect(mock.lists.get(query)!.addEventListener).not.toHaveBeenCalled();

    a.connect();
    // Repeated connect is idempotent.
    a.connect();
    const b = createHost();
    const ctrlB = new LustrousMediaController(b.host, "mobile");
    b.connect();

    expect(mock.matchMedia).toHaveBeenCalledTimes(1);
    const mql = mock.lists.get(query)!;
    expect(mql.addEventListener).toHaveBeenCalledTimes(1);

    mql.dispatch(true);
    expect(ctrlA.matches).toBe(true);
    expect(ctrlB.matches).toBe(true);
    expect(a.requestUpdate).toHaveBeenCalledTimes(1);
    expect(b.requestUpdate).toHaveBeenCalledTimes(1);

    // Removing one subscriber keeps the shared listener active for the other.
    a.disconnect();
    expect(mql.removeEventListener).not.toHaveBeenCalled();
    mql.dispatch(false);
    expect(ctrlA.matches).toBe(true);
    expect(ctrlB.matches).toBe(false);
    expect(a.requestUpdate).toHaveBeenCalledTimes(1);
    expect(b.requestUpdate).toHaveBeenCalledTimes(2);

    // Removing the last subscriber removes the listener and clears the pool entry.
    b.disconnect();
    expect(mql.removeEventListener).toHaveBeenCalledTimes(1);
    expect(mql.listeners.size).toBe(0);
  });

  it("shares pooled queries across multiple LustrousViewportController instances", () => {
    const mock = createMockMatchMedia({ "(max-width: 768px)": true, "(max-width: 959.98px)": true });
    Object.defineProperty(globalThis, "matchMedia", { value: mock.matchMedia, configurable: true, writable: true });

    const h1 = createHost();
    const v1 = new LustrousViewportController(h1.host);
    h1.connect();
    const h2 = createHost();
    const v2 = new LustrousViewportController(h2.host);
    h2.connect();

    expect(v1.isMobile).toBe(true);
    expect(v2.isShellMobile).toBe(true);
    expect(mock.matchMedia).toHaveBeenCalledTimes(2);

    h1.disconnect();
    h2.disconnect();
  });

  it("migrates connected pooled listeners when globalThis.matchMedia is replaced and detaches the old listener once", () => {
    const query = "(max-width: 768px)";
    const first = createMockMatchMedia({ [query]: false });
    Object.defineProperty(globalThis, "matchMedia", { value: first.matchMedia, configurable: true, writable: true });

    const h1 = createHost();
    const ctrl1 = new LustrousMediaController(h1.host, query);
    h1.connect();
    const firstMql = first.lists.get(query)!;
    expect(firstMql.listeners.size).toBe(1);

    const second = createMockMatchMedia({ [query]: true });
    Object.defineProperty(globalThis, "matchMedia", { value: second.matchMedia, configurable: true, writable: true });

    const h2 = createHost();
    const ctrl2 = new LustrousMediaController(h2.host, query);
    h2.connect();

    expect(firstMql.removeEventListener).toHaveBeenCalledTimes(1);
    expect(ctrl1.matches).toBe(true);
    expect(h1.requestUpdate).toHaveBeenCalledTimes(1);
    expect(ctrl2.matches).toBe(true);
    const secondMql = second.lists.get(query)!;
    expect(secondMql.listeners.size).toBe(1);

    // Events on the replaced MediaQueryList are ignored.
    firstMql.dispatch(false);
    expect(ctrl1.matches).toBe(true);
    expect(ctrl2.matches).toBe(true);
    expect(h1.requestUpdate).toHaveBeenCalledTimes(1);

    // Connected ctrl1 continues receiving events from the replacement MediaQueryList.
    secondMql.dispatch(false);
    expect(ctrl1.matches).toBe(false);
    expect(ctrl2.matches).toBe(false);
    expect(h1.requestUpdate).toHaveBeenCalledTimes(2);
    expect(h2.requestUpdate).toHaveBeenCalledTimes(1);

    // Disconnecting h1 leaves h2's listener attached and does not double-remove firstMql's listener.
    h1.disconnect();
    expect(firstMql.removeEventListener).toHaveBeenCalledTimes(1);
    expect(secondMql.removeEventListener).not.toHaveBeenCalled();
    secondMql.dispatch(true);
    expect(ctrl1.matches).toBe(false);
    expect(ctrl2.matches).toBe(true);
    expect(h1.requestUpdate).toHaveBeenCalledTimes(2);
    expect(h2.requestUpdate).toHaveBeenCalledTimes(2);

    h2.disconnect();
    expect(secondMql.removeEventListener).toHaveBeenCalledTimes(1);
  });

  it("skips a sibling controller disconnected synchronously during change dispatch", () => {
    const query = "(max-width: 768px)";
    const mock = createMockMatchMedia({ [query]: false });
    Object.defineProperty(globalThis, "matchMedia", { value: mock.matchMedia, configurable: true, writable: true });

    const h1 = createHost();
    const h2 = createHost();
    const ctrl1 = new LustrousMediaController(h1.host, query);
    h1.requestUpdate.mockImplementation(() => {
      h2.disconnect();
    });
    h1.connect();
    const ctrl2 = new LustrousMediaController(h2.host, query);
    h2.connect();
    expect(mock.matchMedia).toHaveBeenCalledTimes(1);
    mock.lists.get(query)!.dispatch(true);

    expect(ctrl1.matches).toBe(true);
    expect(h1.requestUpdate).toHaveBeenCalledTimes(1);
    expect(ctrl2.matches).toBe(false);
    expect(h2.requestUpdate).not.toHaveBeenCalled();

    h1.disconnect();
    expect(mock.lists.get(query)!.removeEventListener).toHaveBeenCalledTimes(1);
  });

  it("detaches cleanly once when globalThis.matchMedia is removed while connected", () => {
    const query = "(max-width: 768px)";
    const mock = createMockMatchMedia({ [query]: false });
    Object.defineProperty(globalThis, "matchMedia", { value: mock.matchMedia, configurable: true, writable: true });

    const h1 = createHost();
    new LustrousMediaController(h1.host, query);
    h1.connect();
    const mql = mock.lists.get(query)!;

    Object.defineProperty(globalThis, "matchMedia", { value: undefined, configurable: true, writable: true });
    const h2 = createHost();
    const ctrl2 = new LustrousMediaController(h2.host, query);
    expect(ctrl2.matches).toBe(false);
    expect(mql.removeEventListener).toHaveBeenCalledTimes(1);

    h1.disconnect();
    expect(mql.removeEventListener).toHaveBeenCalledTimes(1);
  });
});
