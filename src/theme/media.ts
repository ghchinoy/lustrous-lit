import type { ReactiveController, ReactiveControllerHost } from "lit";
import { breakpoints, type LustrousBreakpoint } from "./tokens.js";

interface MediaPoolEntry {
  mql: MediaQueryList;
  listeners: Set<(matches: boolean) => void>;
  onChange: (e?: MediaQueryListEvent) => void;
  attached: boolean;
}

const pool = new Map<string, MediaPoolEntry>();
let cachedMatchMedia: typeof globalThis.matchMedia | undefined;

function notifyEntry(entry: MediaPoolEntry, matches: boolean): void {
  for (const cb of [...entry.listeners]) {
    if (!entry.listeners.has(cb)) continue;
    cb(matches);
  }
}

function detachEntry(entry: MediaPoolEntry): void {
  if (!entry.attached) return;
  entry.attached = false;
  entry.mql.removeEventListener?.("change", entry.onChange);
}

function attachEntry(entry: MediaPoolEntry, mql: MediaQueryList): void {
  entry.mql = mql;
  const onChange = (e?: MediaQueryListEvent) => {
    if (!entry.attached || entry.onChange !== onChange) return;
    const next = typeof e?.matches === "boolean" ? e.matches : mql.matches === true;
    notifyEntry(entry, next);
  };
  entry.onChange = onChange;
  mql.addEventListener?.("change", onChange);
  entry.attached = true;
}

function syncPool(current: typeof globalThis.matchMedia | undefined): void {
  cachedMatchMedia = current;
  const notifications: Array<[MediaPoolEntry, boolean]> = [];
  for (const [query, entry] of [...pool.entries()]) {
    const prevMatches = entry.mql.matches === true;
    detachEntry(entry);
    if (entry.listeners.size === 0 || typeof current !== "function") {
      if (typeof current !== "function") {
        entry.listeners.clear();
      }
      pool.delete(query);
      continue;
    }
    const nextMql = current.call(globalThis, query);
    if (!nextMql) {
      entry.listeners.clear();
      pool.delete(query);
      continue;
    }
    attachEntry(entry, nextMql);
    const nextMatches = nextMql.matches === true;
    if (nextMatches !== prevMatches) {
      notifications.push([entry, nextMatches]);
    }
  }
  for (const [entry, nextMatches] of notifications) {
    notifyEntry(entry, nextMatches);
  }
}

function currentMatchMedia(): typeof globalThis.matchMedia | undefined {
  const mm = typeof globalThis.matchMedia === "function" ? globalThis.matchMedia : undefined;
  if (cachedMatchMedia !== mm) {
    syncPool(mm);
  }
  return mm;
}

/**
 * Tracks a media query and requests an update on the host when it changes.
 * Shares one `MediaQueryList` and single `"change"` listener per query string
 * across connected controllers.
 *
 * Use only for structural DOM changes (e.g. anchored popover vs. mobile bottom sheet).
 * For layout and styling, prefer CSS media or container queries.
 */
export class LustrousMediaController implements ReactiveController {
  matches = false;
  private entry?: MediaPoolEntry;
  private initialSeed?: { mm: typeof globalThis.matchMedia; mql: MediaQueryList };
  private readonly query: string;

  constructor(
    private readonly host: ReactiveControllerHost,
    query: LustrousBreakpoint | (string & {}),
  ) {
    this.query = query in breakpoints ? breakpoints[query as LustrousBreakpoint] : query;
    const mm = currentMatchMedia();
    if (mm) {
      const existing = pool.get(this.query);
      if (existing) {
        this.matches = existing.mql.matches === true;
      } else {
        const mql = mm.call(globalThis, this.query);
        if (mql) {
          this.initialSeed = { mm, mql };
          this.matches = mql.matches === true;
        }
      }
    }
    host.addController(this);
  }

  private onChange = (matches: boolean) => {
    this.matches = matches;
    this.host.requestUpdate();
  };

  hostConnected() {
    const mm = currentMatchMedia();
    if (this.initialSeed && this.initialSeed.mm !== mm) {
      this.initialSeed = undefined;
    }
    if (this.entry && mm && this.entry.attached && pool.get(this.query) === this.entry) {
      this.matches = this.entry.mql.matches === true;
      return;
    }
    const seed = this.initialSeed;
    this.hostDisconnected();
    if (!mm) {
      this.matches = false;
      return;
    }
    let entry = pool.get(this.query);
    if (!entry) {
      const mql = seed && seed.mm === mm ? seed.mql : mm.call(globalThis, this.query);
      if (!mql) {
        this.matches = false;
        return;
      }
      cachedMatchMedia = mm;
      entry = { mql, listeners: new Set(), onChange: () => {}, attached: false };
      attachEntry(entry, mql);
      pool.set(this.query, entry);
    }
    entry.listeners.add(this.onChange);
    this.entry = entry;
    this.matches = entry.mql.matches === true;
  }

  hostDisconnected() {
    const entry = this.entry;
    this.entry = undefined;
    this.initialSeed = undefined;
    if (!entry) return;
    entry.listeners.delete(this.onChange);
    if (entry.listeners.size === 0) {
      if (entry.attached) {
        detachEntry(entry);
      }
      if (pool.get(this.query) === entry) {
        pool.delete(this.query);
      }
      if (pool.size === 0) {
        cachedMatchMedia = undefined;
      }
    }
  }
}

/** Exposes `isMobile` (≤768px) and `isShellMobile` (≤959.98px, for app-shell navigation). */
export class LustrousViewportController implements ReactiveController {
  private readonly mobile: LustrousMediaController;
  private readonly shellMobile: LustrousMediaController;

  constructor(host: ReactiveControllerHost) {
    this.mobile = new LustrousMediaController(host, "mobile");
    this.shellMobile = new LustrousMediaController(host, "shellMobile");
    host.addController(this);
  }

  get isMobile() {
    return this.mobile.matches;
  }
  get isDesktop() {
    return !this.mobile.matches;
  }
  get isShellMobile() {
    return this.shellMobile.matches;
  }
  get isShellDesktop() {
    return !this.shellMobile.matches;
  }

  hostConnected() {}
}
