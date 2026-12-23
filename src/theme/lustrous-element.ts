import { LitElement, type CSSResultOrNative } from "lit";
import { installLustrousTheme } from "./theme.js";
import { breakpoints } from "./tokens.js";

const WEBKIT_UA_RE = /\bAppleWebKit\//i;
const NON_WEBKIT_UA_RE = /\b(?:Chrome|Chromium|HeadlessChrome|EdgA?|OPR|Android)\b/i;
const WIDTH_MEDIA_RE = /(?:^|[\s(])(?:(?:min|max)-)?width(?=\s*[:<>=)])/i;

/**
 * Returns true for WebKit engines (Safari, iOS WebKit browsers, Playwright WebKit)
 * and false for Chromium/Blink, Firefox/Gecko, and SSR runtimes.
 */
export function isWebKitEngine(nav?: Pick<Navigator, "userAgent">): boolean {
  const ua = nav?.userAgent;
  if (typeof ua !== "string" || ua.length === 0) return false;
  return WEBKIT_UA_RE.test(ua) && !NON_WEBKIT_UA_RE.test(ua);
}

type EnginePredicate = (win: Window) => boolean;
const defaultEnginePredicate: EnginePredicate = (win) => isWebKitEngine(win.navigator);
let enginePredicate: EnginePredicate = defaultEnginePredicate;

/** @internal Test hook to override WebKit engine detection in unit tests. */
export function _setWebKitEnginePredicateForTest(predicate?: EnginePredicate): void {
  enginePredicate = predicate ?? defaultEnginePredicate;
}

/** Cached per-sheet result indicating whether the sheet contains a viewport-width @media rule. */
const sheetHasWidthMediaCache = new WeakMap<CSSStyleSheet, boolean>();

/** Cached per-class list of deduplicated qualifying stylesheets. */
const classBreakpointSheets = new WeakMap<typeof LitElement, readonly CSSStyleSheet[]>();

interface WindowBreakpointState {
  epoch: number;
  connectedCount: number;
  activeSheets: Map<CSSStyleSheet, number>;
  sheetEpochs: WeakMap<CSSStyleSheet, number>;
  flushScheduled: boolean;
  mqlMobile?: MediaQueryList;
  mqlShellMobile?: MediaQueryList;
  onChange?: () => void;
  lastMatches?: [boolean, boolean];
}

interface TrackedConnection {
  win: Window;
  sheets: readonly CSSStyleSheet[];
}

const windowStates = new WeakMap<Window, WindowBreakpointState>();
const instanceConnections = new WeakMap<LustrousElement, TrackedConnection>();

function rulesHaveWidthMedia(rules: CSSRuleList): boolean {
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (typeof CSSMediaRule !== "undefined" && rule instanceof CSSMediaRule) {
      const condition = rule.conditionText || rule.media?.mediaText || "";
      if (WIDTH_MEDIA_RE.test(condition)) return true;
    }
    const nested = (rule as { cssRules?: CSSRuleList }).cssRules;
    if (nested && nested.length > 0 && rulesHaveWidthMedia(nested)) {
      return true;
    }
  }
  return false;
}

function sheetHasWidthMedia(sheet: CSSStyleSheet): boolean {
  const cached = sheetHasWidthMediaCache.get(sheet);
  if (cached !== undefined) return cached;
  let result = false;
  try {
    result = rulesHaveWidthMedia(sheet.cssRules);
  } catch {
    /* cross-origin or inaccessible stylesheets are ignored */
  }
  sheetHasWidthMediaCache.set(sheet, result);
  return result;
}

function getQualifyingSheets(cls: typeof LitElement): readonly CSSStyleSheet[] {
  const cached = classBreakpointSheets.get(cls);
  if (cached !== undefined) return cached;
  if (typeof CSSStyleSheet === "undefined") return [];
  const styles = cls.elementStyles as CSSResultOrNative[] | undefined;
  if (!styles || styles.length === 0) {
    classBreakpointSheets.set(cls, []);
    return [];
  }
  const unique = new Set<CSSStyleSheet>();
  for (const s of styles) {
    const sheet =
      s instanceof CSSStyleSheet
        ? s
        : (s as { styleSheet?: CSSStyleSheet } | null | undefined)?.styleSheet;
    if (!sheet || unique.has(sheet)) continue;
    if (sheetHasWidthMedia(sheet)) {
      unique.add(sheet);
    }
  }
  const result = unique.size > 0 ? [...unique] : [];
  classBreakpointSheets.set(cls, result);
  return result;
}

function touchSheet(sheet: CSSStyleSheet): void {
  try {
    const i = sheet.insertRule("@media all {}", sheet.cssRules.length);
    sheet.deleteRule(i);
  } catch {
    /* immutable sheets are left untouched */
  }
}

function getWindowState(win: Window): WindowBreakpointState {
  let state = windowStates.get(win);
  if (!state) {
    state = {
      epoch: 0,
      connectedCount: 0,
      activeSheets: new Map(),
      sheetEpochs: new WeakMap(),
      flushScheduled: false,
    };
    windowStates.set(win, state);
  }
  return state;
}

function flushBreakpointRefresh(state: WindowBreakpointState): void {
  state.flushScheduled = false;
  if (state.mqlMobile && state.mqlShellMobile) {
    state.lastMatches = [
      state.mqlMobile.matches === true,
      state.mqlShellMobile.matches === true,
    ];
  }
  state.epoch += 1;
  const epoch = state.epoch;
  for (const sheet of state.activeSheets.keys()) {
    touchSheet(sheet);
    state.sheetEpochs.set(sheet, epoch);
  }
}

/**
 * WebKit caches media-query results per adopted stylesheet and only refreshes
 * sheets currently in use. Watch breakpoint flips per Window, coalesce simultaneous
 * crossings into one microtask pass, and touch only connected qualifying sheets.
 */
function attachBreakpointWatchers(win: Window, state: WindowBreakpointState): void {
  if (state.onChange || typeof win.matchMedia !== "function") return;
  const mqlMobile = win.matchMedia(breakpoints.mobile);
  const mqlShellMobile = win.matchMedia(breakpoints.shellMobile);
  if (!mqlMobile || !mqlShellMobile) return;

  const currentMatches: [boolean, boolean] = [
    mqlMobile.matches === true,
    mqlShellMobile.matches === true,
  ];
  if (
    state.lastMatches &&
    (state.lastMatches[0] !== currentMatches[0] || state.lastMatches[1] !== currentMatches[1])
  ) {
    state.epoch += 1;
  }
  state.lastMatches = currentMatches;

  const onChange = () => {
    const nextMatches: [boolean, boolean] = [
      mqlMobile.matches === true,
      mqlShellMobile.matches === true,
    ];
    if (
      state.lastMatches &&
      state.lastMatches[0] === nextMatches[0] &&
      state.lastMatches[1] === nextMatches[1]
    ) {
      return;
    }
    state.lastMatches = nextMatches;
    if (!state.flushScheduled) {
      state.flushScheduled = true;
      queueMicrotask(() => flushBreakpointRefresh(state));
    }
  };

  state.mqlMobile = mqlMobile;
  state.mqlShellMobile = mqlShellMobile;
  state.onChange = onChange;
  mqlMobile.addEventListener?.("change", onChange);
  mqlShellMobile.addEventListener?.("change", onChange);
}

function detachBreakpointWatchers(state: WindowBreakpointState): void {
  if (!state.onChange) return;
  const { mqlMobile, mqlShellMobile, onChange } = state;
  if (mqlMobile && mqlShellMobile) {
    state.lastMatches = [mqlMobile.matches === true, mqlShellMobile.matches === true];
  }
  mqlMobile?.removeEventListener?.("change", onChange);
  mqlShellMobile?.removeEventListener?.("change", onChange);
  state.mqlMobile = undefined;
  state.mqlShellMobile = undefined;
  state.onChange = undefined;
}

function connectBreakpointTracking(el: LustrousElement, win: Window): void {
  if (instanceConnections.has(el)) {
    disconnectBreakpointTracking(el);
  }
  if (!enginePredicate(win) || typeof win.matchMedia !== "function") return;

  const sheets = getQualifyingSheets(el.constructor as typeof LitElement);
  if (sheets.length === 0) return;

  const state = getWindowState(win);
  state.connectedCount += 1;
  if (state.connectedCount === 1) {
    attachBreakpointWatchers(win, state);
  }

  for (const sheet of sheets) {
    const prevCount = state.activeSheets.get(sheet) ?? 0;
    state.activeSheets.set(sheet, prevCount + 1);

    const recordedEpoch = state.sheetEpochs.get(sheet);
    if (recordedEpoch === undefined) {
      if (state.epoch > 0) {
        touchSheet(sheet);
      }
      state.sheetEpochs.set(sheet, state.epoch);
    } else if (recordedEpoch < state.epoch) {
      touchSheet(sheet);
      state.sheetEpochs.set(sheet, state.epoch);
    }
  }

  instanceConnections.set(el, { win, sheets });
}

function disconnectBreakpointTracking(el: LustrousElement): void {
  const tracked = instanceConnections.get(el);
  if (!tracked) return;
  instanceConnections.delete(el);

  const state = windowStates.get(tracked.win);
  if (!state) return;

  for (const sheet of tracked.sheets) {
    const nextCount = (state.activeSheets.get(sheet) ?? 0) - 1;
    if (nextCount <= 0) {
      state.activeSheets.delete(sheet);
    } else {
      state.activeSheets.set(sheet, nextCount);
    }
  }

  state.connectedCount = Math.max(0, state.connectedCount - 1);
  if (state.connectedCount === 0) {
    detachBreakpointWatchers(state);
  }
}

/**
 * Base class for Lustrous Lit components. Ensures the Lustrous theme stylesheet
 * is adopted on first connect so `--lustrous-*` tokens always resolve, and replays
 * `slotchange` once after hydrating declarative shadow DOM.
 */
export class LustrousElement extends LitElement {
  private readonly lustrousHydrated = !!this.shadowRoot;

  override connectedCallback(): void {
    installLustrousTheme(this.ownerDocument);
    const win = this.ownerDocument.defaultView;
    if (win) connectBreakpointTracking(this, win);
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    disconnectBreakpointTracking(this);
    super.disconnectedCallback();
  }

  protected override firstUpdated(changed: Parameters<LitElement["firstUpdated"]>[0]): void {
    super.firstUpdated(changed);
    if (!this.lustrousHydrated) return;
    for (const slot of this.renderRoot.querySelectorAll("slot")) {
      slot.dispatchEvent(new Event("slotchange", { bubbles: true }));
    }
  }
}
