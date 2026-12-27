import type { ReactiveController, ReactiveControllerHost } from "lit";
import { registerExternalModal, unregisterExternalModal } from "../internal/modal-registry.js";
import {
  findEnclosingScope,
  getSharedScopeRegistry,
  hasExternalOpenModalDialog,
  hasOpenModalDialog,
  isComposingKeyboardEvent,
  LUSTROUS_SHORTCUT_SCOPE_ATTR,
  LustrousShortcutScopeController,
  ROOT_SCOPE_ID,
  ShortcutScopeRegistry,
  type EventDispatchState,
  type LustrousShortcutScopeOptions,
  type ScopeIdSource,
} from "../internal/shortcut-scope.js";

export {
  hasExternalOpenModalDialog,
  hasOpenModalDialog,
  LUSTROUS_SHORTCUT_SCOPE_ATTR,
  LustrousShortcutScopeController,
  registerExternalModal,
  ROOT_SCOPE_ID,
  unregisterExternalModal,
  type LustrousShortcutScopeOptions,
};

/**
 * Declarative shortcut binding string (e.g. `"Mod+Shift+O"`, `"Shift+Escape"`, `"Mod+/"`)
 * or ordered list of binding strings where the first entry is the primary display chord
 * (e.g. `["Mod+Shift+K", "Mod+K", "Meta+K"]`).
 */
export type LustrousShortcutKeyInput = string | readonly string[];
export type ShortcutKeyInput = LustrousShortcutKeyInput;

/** Parsed representation of a single shortcut chord string. */
export interface LustrousParsedShortcutChord {
  readonly key: string;
  readonly displayKey: string;
  readonly ariaKey: string;
  readonly mod: boolean;
  readonly meta: boolean;
  readonly ctrl: boolean;
  readonly shift: boolean;
  readonly alt: boolean;
  readonly ignoreShift: boolean;
}
export type ParsedShortcutChord = LustrousParsedShortcutChord;

interface NormalizedKeyEntry {
  readonly key: string;
  readonly displayKey: string;
  readonly ariaKey: string;
}

const KEY_ALIASES: Readonly<Record<string, NormalizedKeyEntry>> = {
  esc: { key: "escape", displayKey: "Esc", ariaKey: "Escape" },
  escape: { key: "escape", displayKey: "Esc", ariaKey: "Escape" },
  enter: { key: "enter", displayKey: "Enter", ariaKey: "Enter" },
  return: { key: "enter", displayKey: "Enter", ariaKey: "Enter" },
  space: { key: " ", displayKey: "Space", ariaKey: "Space" },
  tab: { key: "tab", displayKey: "Tab", ariaKey: "Tab" },
  backspace: { key: "backspace", displayKey: "Backspace", ariaKey: "Backspace" },
  delete: { key: "delete", displayKey: "Delete", ariaKey: "Delete" },
  left: { key: "arrowleft", displayKey: "←", ariaKey: "ArrowLeft" },
  arrowleft: { key: "arrowleft", displayKey: "←", ariaKey: "ArrowLeft" },
  right: { key: "arrowright", displayKey: "→", ariaKey: "ArrowRight" },
  arrowright: { key: "arrowright", displayKey: "→", ariaKey: "ArrowRight" },
  up: { key: "arrowup", displayKey: "↑", ariaKey: "ArrowUp" },
  arrowup: { key: "arrowup", displayKey: "↑", ariaKey: "ArrowUp" },
  down: { key: "arrowdown", displayKey: "↓", ariaKey: "ArrowDown" },
  arrowdown: { key: "arrowdown", displayKey: "↓", ariaKey: "ArrowDown" },
};

/** Whether the current browser runs on macOS, where `Mod` maps to Cmd (`metaKey`). */
export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac/iu.test(navigator.userAgent);
}

/**
 * Wraps `text` in Unicode first-strong isolate marks (FSI … PDI) so shortcut strings
 * keep their own direction inside right-to-left labels.
 */
export function isolateBidi(text: string): string {
  return `\u2068${text}\u2069`;
}

/** Formats a control label with its shortcut hint, such as `Search (⇧⌘K)`. */
export function formatShortcutHint(label: string, shortcut: string): string {
  return `${label} (${isolateBidi(shortcut)})`;
}

function splitChordTokens(chordStr: string): readonly string[] {
  const trimmed = chordStr.trim();
  if (!trimmed) return [];
  const tokens: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i] ?? "";
    if (ch === "+" && current.length > 0 && i < trimmed.length - 1) {
      tokens.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current.trim());
  return tokens;
}

/** Parses a single shortcut chord string (such as `"Mod+Shift+O"` or `"Mod+/"`) into a normalized descriptor. */
export function parseShortcutChord(chordStr: string): LustrousParsedShortcutChord {
  const tokens = splitChordTokens(chordStr);
  let mod = false;
  let meta = false;
  let ctrl = false;
  let shift = false;
  let alt = false;
  let key = "";
  let displayKey = "";
  let ariaKey = "";

  for (const rawToken of tokens) {
    const lower = rawToken.toLowerCase();
    if (lower === "mod") {
      mod = true;
    } else if (lower === "meta" || lower === "cmd" || lower === "command") {
      meta = true;
    } else if (lower === "ctrl" || lower === "control") {
      ctrl = true;
    } else if (lower === "shift") {
      shift = true;
    } else if (lower === "alt" || lower === "option" || lower === "opt") {
      alt = true;
    } else {
      const alias = KEY_ALIASES[lower];
      if (alias) {
        key = alias.key;
        displayKey = alias.displayKey;
        ariaKey = alias.ariaKey;
      } else if (rawToken.length === 1) {
        key = rawToken.toLowerCase();
        displayKey = rawToken.toUpperCase();
        ariaKey = rawToken.toUpperCase();
      } else {
        key = lower;
        displayKey = rawToken;
        ariaKey = rawToken;
      }
    }
  }

  const isPunctuationSingleChar = key.length === 1 && !/^[a-z0-9]$/i.test(key);
  const ignoreShift = !shift && isPunctuationSingleChar;

  return { key, displayKey, ariaKey, mod, meta, ctrl, shift, alt, ignoreShift };
}

export function normalizeShortcutChords(keys: LustrousShortcutKeyInput): readonly LustrousParsedShortcutChord[] {
  const list = typeof keys === "string" ? [keys] : keys;
  const parsed: LustrousParsedShortcutChord[] = [];
  for (const item of list) {
    const chord = parseShortcutChord(item);
    if (chord.key) parsed.push(chord);
  }
  return parsed;
}

function getCodeFallbackKey(code: string | undefined): string | undefined {
  if (!code) return undefined;
  if (code.length === 4 && code.startsWith("Key")) {
    return code.slice(3).toLowerCase();
  }
  if (code.length === 6 && code.startsWith("Digit")) {
    return code.slice(5);
  }
  return undefined;
}

function matchesKeyByCode(code: string | undefined, targetKey: string): boolean {
  return targetKey.length === 1 && getCodeFallbackKey(code) === targetKey;
}

export function matchesParsedChord(
  event: KeyboardEvent,
  chord: LustrousParsedShortcutChord,
  isMac: boolean,
): boolean {
  if (!chord.key || typeof event.key !== "string") return false;
  const keyMatches = chord.ignoreShift
    ? event.key === chord.key
    : event.key.toLowerCase() === chord.key || matchesKeyByCode(event.code, chord.key);
  if (!keyMatches) return false;
  const expectedMeta = chord.meta || (isMac && chord.mod);
  const expectedCtrl = chord.ctrl || (!isMac && chord.mod);
  return (
    event.metaKey === expectedMeta &&
    event.ctrlKey === expectedCtrl &&
    (chord.ignoreShift || event.shiftKey === chord.shift) &&
    event.altKey === chord.alt
  );
}

/** Returns whether `event` matches any of the shortcut chords in `keys` on the current platform. */
export function matchesShortcut(
  event: KeyboardEvent,
  keys: LustrousShortcutKeyInput,
  isMac: boolean = isMacPlatform(),
): boolean {
  if (typeof event.key !== "string") return false;
  const chords = normalizeShortcutChords(keys);
  for (const chord of chords) {
    if (matchesParsedChord(event, chord, isMac)) return true;
  }
  return false;
}

/**
 * Returns individual key labels for the primary shortcut chord in platform display order
 * (`⌃ ⌥ ⇧ ⌘` on macOS, `Ctrl Alt Shift Meta` elsewhere), suitable for `<lustrous-kbd .keys=${...}>`.
 */
export function getShortcutKeyLabels(
  keys: LustrousShortcutKeyInput,
  isMac: boolean = isMacPlatform(),
): readonly string[] {
  const primaryStr = typeof keys === "string" ? keys : (keys[0] ?? "");
  const chord = parseShortcutChord(primaryStr);
  if (!chord.key) return [];
  const hasCtrl = chord.ctrl || (!isMac && chord.mod);
  const hasAlt = chord.alt;
  const hasShift = chord.shift;
  const hasMeta = chord.meta || (isMac && chord.mod);

  const labels: string[] = [];
  if (hasCtrl) labels.push(isMac ? "⌃" : "Ctrl");
  if (hasAlt) labels.push(isMac ? "⌥" : "Alt");
  if (hasShift) labels.push(isMac ? "⇧" : "Shift");
  if (hasMeta) labels.push(isMac ? "⌘" : "Meta");
  labels.push(chord.displayKey);
  return labels;
}

const SPOKEN_KEYCAP_MAP: Readonly<Record<string, string>> = {
  "⌃": "Control",
  Ctrl: "Control",
  "⌥": "Option",
  "⇧": "Shift",
  "⌘": "Command",
  "←": "Left Arrow",
  "→": "Right Arrow",
  "↑": "Up Arrow",
  "↓": "Down Arrow",
  "⏎": "Enter",
  "↵": "Enter",
  "⌫": "Backspace",
  "⌦": "Delete",
  "⇥": "Tab",
  "⎋": "Escape",
  Esc: "Escape",
  Del: "Delete",
};

/** Maps a visual keycap symbol or abbreviation (e.g. `"⌘"`, `"⇧"`, `"←"`) to its spoken name for assistive technology. */
export function getSpokenShortcutKey(keycap: string): string {
  return SPOKEN_KEYCAP_MAP[keycap] ?? keycap;
}

/** Formats keycap labels into a spoken string for assistive technologies (e.g. `["⇧", "⌘", "K"]` → `"Shift Command K"`). */
export function getSpokenShortcutLabel(caps: readonly string[]): string {
  return caps.map(getSpokenShortcutKey).join(" ");
}

/** Formats the primary shortcut chord into a compact human-readable string (`"⇧⌘O"` or `"Ctrl+Shift+O"`). */
export function formatShortcut(
  keys: LustrousShortcutKeyInput,
  isMac: boolean = isMacPlatform(),
): string {
  const labels = getShortcutKeyLabels(keys, isMac);
  if (labels.length === 0) return "";
  return isMac ? labels.join("") : labels.join("+");
}

/** Formats `keys` into a space-separated W3C `aria-keyshortcuts` attribute string. */
export function getAriaKeyShortcuts(
  keys: LustrousShortcutKeyInput,
  isMac: boolean = isMacPlatform(),
): string {
  const chords = normalizeShortcutChords(keys);
  const hasModChord = chords.some((chord) => chord.mod);
  const tokens: string[] = [];

  for (const chord of chords) {
    if (!isMac && hasModChord && chord.meta && !chord.mod && !chord.ctrl) continue;
    const parts: string[] = [];
    const hasCtrl = chord.ctrl || (!isMac && chord.mod);
    const hasMeta = chord.meta || (isMac && chord.mod);
    if (hasCtrl) parts.push("Control");
    if (hasMeta) parts.push("Meta");
    if (chord.alt) parts.push("Alt");
    if (chord.shift) parts.push("Shift");
    parts.push(chord.ariaKey);
    const token = parts.join("+");
    if (!tokens.includes(token)) tokens.push(token);
  }

  return tokens.join(" ");
}

export interface ShortcutRegistrationInput {
  readonly id?: string;
  readonly scopeId: ScopeIdSource;
  readonly keys: LustrousShortcutKeyInput;
  readonly enabled: boolean;
  readonly phase: "capture" | "bubble";
  readonly priority?: number;
  readonly allowInInput?: boolean;
  readonly allowRepeat?: boolean;
  readonly suppressWhenBlocked?: boolean;
  readonly onTrigger: (event: KeyboardEvent) => boolean | void;
  readonly onTriggered?: () => void;
}

interface InternalShortcutRegistration {
  readonly token: symbol;
  readonly order: number;
  readonly id?: string;
  readonly scopeId: ScopeIdSource;
  readonly chords: readonly LustrousParsedShortcutChord[];
  readonly enabled: boolean;
  readonly phase: "capture" | "bubble";
  readonly priority: number;
  readonly allowInInput: boolean;
  readonly allowRepeat: boolean;
  readonly suppressWhenBlocked: boolean;
  readonly onTrigger: (event: KeyboardEvent) => boolean | void;
  readonly onTriggered?: () => void;
}

function resolveScopeSource(source: ScopeIdSource): string {
  return typeof source === "function" ? source() : source;
}

function deepestEventTarget(event: Event): EventTarget | null {
  if (typeof event.composedPath === "function") {
    const path = event.composedPath();
    if (path.length > 0) return path[0] ?? null;
  }
  return event.target;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLElement) {
    if (target.isContentEditable) return true;
    const { tagName } = target;
    if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return true;
  }
  return target.closest('[contenteditable="true"]') !== null;
}

function isModifiedOrEscapeChord(chord: LustrousParsedShortcutChord): boolean {
  return chord.mod || chord.meta || chord.ctrl || chord.alt || chord.key === "escape";
}

function isModifiedChord(chord: LustrousParsedShortcutChord): boolean {
  return chord.mod || chord.meta || chord.ctrl || chord.alt;
}

/** Document-level (or isolated) keyboard shortcut dispatcher and overlay scope stack. */
export class ShortcutManager {
  readonly scopeRegistry: ShortcutScopeRegistry;
  private readonly registrations = new Map<symbol, InternalShortcutRegistration>();
  private readonly registrationsByKey = new Map<string, Set<InternalShortcutRegistration>>();
  private readonly subscriberCounts = new Map<string, number>();
  private readonly activeShortcutListeners = new Set<() => void>();
  private activeShortcutsSnapshot: ReadonlySet<string> = new Set();
  private nextRegistrationOrder = 0;
  private isListeningOnWindow = false;

  private readonly handleCaptureKeyDown = (event: KeyboardEvent): void => {
    this.dispatchKeyDown(event, "capture");
  };

  private readonly handleBubbleKeyDown = (event: KeyboardEvent): void => {
    this.dispatchKeyDown(event, "bubble");
  };

  constructor(scopeRegistry: ShortcutScopeRegistry = new ShortcutScopeRegistry()) {
    this.scopeRegistry = scopeRegistry;
    this.scopeRegistry.setBlockingEscapeChecker((scopeId, resolvedEvent) =>
      this.hasBlockingEscapeRegistration(scopeId, resolvedEvent),
    );
  }

  activateScope(id: string, parentId: ScopeIdSource = ROOT_SCOPE_ID): () => void {
    return this.scopeRegistry.activateScope(id, parentId);
  }

  hasActiveScope(id: string): boolean {
    return this.scopeRegistry.hasActiveScope(id);
  }

  getTopScopeId(): string {
    return this.scopeRegistry.getTopScopeId();
  }

  subscribeScopes(listener: () => void): () => void {
    return this.scopeRegistry.subscribeScopes(listener);
  }

  canScopeHandleEscape(
    scopeId: string,
    event?: Event,
    options?: { readonly ignoreScopeRegistrations?: boolean; readonly claimToken?: symbol },
  ): boolean {
    return this.scopeRegistry.canScopeHandleEscape(scopeId, event, options);
  }

  private hasBlockingEscapeRegistration(scopeId: string, resolvedEvent?: Event): boolean {
    const escapeBucket = this.registrationsByKey.get("escape");
    if (!escapeBucket || escapeBucket.size === 0) return false;
    const isMac = isMacPlatform();
    const isKeyboard = resolvedEvent instanceof KeyboardEvent;
    let editableTarget: boolean | undefined;
    const getEditableTarget = (): boolean => {
      if (editableTarget === undefined) {
        editableTarget = isKeyboard && isEditableElement(deepestEventTarget(resolvedEvent));
      }
      return editableTarget;
    };

    for (const reg of escapeBucket) {
      if (
        !reg.enabled ||
        (isKeyboard && reg.phase === "capture") ||
        resolveScopeSource(reg.scopeId) !== scopeId ||
        (!reg.allowInInput && getEditableTarget())
      ) {
        continue;
      }
      for (const chord of reg.chords) {
        if (
          chord.key === "escape" &&
          !chord.mod &&
          !chord.meta &&
          !chord.ctrl &&
          !chord.shift &&
          !chord.alt &&
          (!isKeyboard || matchesParsedChord(resolvedEvent, chord, isMac))
        ) {
          return true;
        }
      }
    }
    return false;
  }

  registerShortcut(input: ShortcutRegistrationInput): () => void {
    const chords = normalizeShortcutChords(input.keys);
    const defaultAllowInInput =
      chords.length === 0 || chords.some((chord) => isModifiedOrEscapeChord(chord));
    const defaultSuppressWhenBlocked = chords.some((chord) => isModifiedChord(chord));

    const token = Symbol("shortcut");
    this.nextRegistrationOrder += 1;
    const reg: InternalShortcutRegistration = {
      token,
      order: this.nextRegistrationOrder,
      id: input.id,
      scopeId: input.scopeId,
      chords,
      enabled: input.enabled,
      phase: input.phase,
      priority: input.priority ?? 0,
      allowInInput: input.allowInInput ?? defaultAllowInInput,
      allowRepeat: input.allowRepeat ?? false,
      suppressWhenBlocked: input.suppressWhenBlocked ?? defaultSuppressWhenBlocked,
      onTrigger: input.onTrigger,
      onTriggered: input.onTriggered,
    };
    this.registrations.set(token, reg);

    if (reg.enabled) {
      for (const chord of chords) {
        let bucket = this.registrationsByKey.get(chord.key);
        if (!bucket) {
          bucket = new Set();
          this.registrationsByKey.set(chord.key, bucket);
        }
        bucket.add(reg);
      }
    }

    const unregisterActiveId =
      input.id && input.enabled ? this.registerActiveShortcut(input.id) : undefined;
    this.syncWindowListeners();

    let unregistered = false;
    return () => {
      if (unregistered) return;
      unregistered = true;
      this.registrations.delete(token);
      if (reg.enabled) {
        for (const chord of chords) {
          const bucket = this.registrationsByKey.get(chord.key);
          if (bucket) {
            bucket.delete(reg);
            if (bucket.size === 0) this.registrationsByKey.delete(chord.key);
          }
        }
      }
      unregisterActiveId?.();
      this.syncWindowListeners();
    };
  }

  registerActiveShortcut(id: string): () => void {
    const prevCount = this.subscriberCounts.get(id) ?? 0;
    this.subscriberCounts.set(id, prevCount + 1);
    if (prevCount === 0) this.rebuildActiveShortcutsSnapshot();
    let unregistered = false;
    return () => {
      if (unregistered) return;
      unregistered = true;
      const currentCount = (this.subscriberCounts.get(id) ?? 1) - 1;
      if (currentCount <= 0) {
        this.subscriberCounts.delete(id);
        this.rebuildActiveShortcutsSnapshot();
      } else {
        this.subscriberCounts.set(id, currentCount);
      }
    };
  }

  getActiveShortcutIds(): ReadonlySet<string> {
    return this.activeShortcutsSnapshot;
  }

  subscribeActiveShortcuts(listener: () => void): () => void {
    this.activeShortcutListeners.add(listener);
    return () => {
      this.activeShortcutListeners.delete(listener);
    };
  }

  resetForTesting(): void {
    const hadActiveShortcuts =
      this.subscriberCounts.size > 0 || this.activeShortcutsSnapshot.size > 0;

    this.subscriberCounts.clear();
    this.activeShortcutsSnapshot = new Set();
    this.registrations.clear();
    this.registrationsByKey.clear();
    this.nextRegistrationOrder = 0;
    this.scopeRegistry.resetScopes();
    this.syncWindowListeners();

    if (hadActiveShortcuts) {
      for (const listener of this.activeShortcutListeners) listener();
    }
  }

  private dispatchKeyDown(event: KeyboardEvent, phase: "capture" | "bubble"): void {
    this.scopeRegistry.trackActiveEscapeEvent(event);
    if (isComposingKeyboardEvent(event) || event.defaultPrevented) return;

    const existingState = this.scopeRegistry.getEventState(event);
    if (existingState?.claimed || existingState?.hasExternalModal) return;

    if (typeof event.key !== "string" || this.registrationsByKey.size === 0) return;

    const primaryKey = event.key.toLowerCase();
    const primaryBucket = this.registrationsByKey.get(primaryKey);
    const codeKey = getCodeFallbackKey(event.code);
    const codeBucket =
      codeKey && codeKey !== primaryKey ? this.registrationsByKey.get(codeKey) : undefined;
    if (!primaryBucket && !codeBucket) return;

    const isMac = isMacPlatform();
    let editableTarget: boolean | undefined;
    const getEditableTarget = (): boolean => {
      if (editableTarget === undefined) {
        editableTarget = isEditableElement(deepestEventTarget(event));
      }
      return editableTarget;
    };

    let state: EventDispatchState | undefined = existingState;
    let topScopeId: string | undefined;
    const matchingRegistrations: InternalShortcutRegistration[] = [];
    let hasTopScopeBubbleMatch = false;
    let firstSuppressCandidate: InternalShortcutRegistration | undefined;

    const evaluateCandidate = (reg: InternalShortcutRegistration): boolean => {
      if (phase === "bubble" && reg.phase !== "bubble") return true;
      if (!this.canRegistrationMatchEvent(event, reg, isMac, getEditableTarget)) return true;

      if (!state) state = this.scopeRegistry.ensureEventState(event);
      if (this.scopeRegistry.getEventHasExternalModal(state, event)) return false;
      if (topScopeId === undefined) topScopeId = this.scopeRegistry.getEventTopScopeId(state);

      if (reg.phase === phase) {
        const regScopeId = resolveScopeSource(reg.scopeId);
        if (regScopeId === topScopeId) {
          matchingRegistrations.push(reg);
        } else if (
          phase === "capture" &&
          topScopeId !== ROOT_SCOPE_ID &&
          reg.suppressWhenBlocked &&
          (regScopeId === ROOT_SCOPE_ID || this.scopeRegistry.hasActiveScope(regScopeId)) &&
          (!firstSuppressCandidate || reg.order < firstSuppressCandidate.order)
        ) {
          firstSuppressCandidate = reg;
        }
      } else if (phase === "capture" && topScopeId !== ROOT_SCOPE_ID) {
        const regScopeId = resolveScopeSource(reg.scopeId);
        if (reg.phase === "bubble" && regScopeId === topScopeId) {
          hasTopScopeBubbleMatch = true;
        } else if (
          reg.suppressWhenBlocked &&
          regScopeId !== topScopeId &&
          (regScopeId === ROOT_SCOPE_ID || this.scopeRegistry.hasActiveScope(regScopeId)) &&
          (!firstSuppressCandidate || reg.order < firstSuppressCandidate.order)
        ) {
          firstSuppressCandidate = reg;
        }
      }
      return true;
    };

    if (primaryBucket) {
      for (const reg of primaryBucket) {
        if (!evaluateCandidate(reg)) return;
      }
    }
    if (codeBucket) {
      for (const reg of codeBucket) {
        if (primaryBucket?.has(reg)) continue;
        if (!evaluateCandidate(reg)) return;
      }
    }

    if (!state || topScopeId === undefined) return;

    if (matchingRegistrations.length > 1) {
      matchingRegistrations.sort((a, b) => b.priority - a.priority || a.order - b.order);
    }

    for (const reg of matchingRegistrations) {
      if (event.repeat && !reg.allowRepeat) {
        event.preventDefault();
        if (phase === "capture") event.stopPropagation();
        state.claimed = true;
        state.claimedBy = reg.token;
        return;
      }

      const result = reg.onTrigger(event);
      if (result === false) continue;

      event.preventDefault();
      if (phase === "capture") event.stopPropagation();
      state.claimed = true;
      state.claimedBy = reg.token;
      reg.onTriggered?.();
      return;
    }

    if (phase === "capture" && !state.claimed && topScopeId !== ROOT_SCOPE_ID) {
      if (hasTopScopeBubbleMatch) return;
      if (firstSuppressCandidate) {
        event.preventDefault();
        event.stopPropagation();
        state.claimed = true;
        state.claimedBy = firstSuppressCandidate.token;
        return;
      }
    }
  }

  private canRegistrationMatchEvent(
    event: KeyboardEvent,
    reg: InternalShortcutRegistration,
    isMac: boolean,
    getEditableTarget: () => boolean,
  ): boolean {
    if (!reg.enabled) return false;
    let chordMatched = false;
    for (const chord of reg.chords) {
      if (matchesParsedChord(event, chord, isMac)) {
        chordMatched = true;
        break;
      }
    }
    if (!chordMatched) return false;
    if (!reg.allowInInput && getEditableTarget()) return false;
    return true;
  }

  private rebuildActiveShortcutsSnapshot(): void {
    const next = new Set<string>();
    for (const [id, count] of this.subscriberCounts) {
      if (count > 0) next.add(id);
    }
    this.activeShortcutsSnapshot = next;
    for (const listener of this.activeShortcutListeners) listener();
  }

  private syncWindowListeners(): void {
    if (typeof window === "undefined") return;
    const shouldListen = this.registrations.size > 0;
    if (shouldListen && !this.isListeningOnWindow) {
      window.addEventListener("keydown", this.handleCaptureKeyDown, true);
      window.addEventListener("keydown", this.handleBubbleKeyDown, false);
      this.isListeningOnWindow = true;
      this.scopeRegistry.setExternalWindowListenerActive(true);
    } else if (!shouldListen && this.isListeningOnWindow) {
      window.removeEventListener("keydown", this.handleCaptureKeyDown, true);
      window.removeEventListener("keydown", this.handleBubbleKeyDown, false);
      this.isListeningOnWindow = false;
      this.scopeRegistry.setExternalWindowListenerActive(false);
    }
  }
}

let sharedShortcutManager: ShortcutManager | undefined;

export function getSharedShortcutManager(): ShortcutManager {
  if (!sharedShortcutManager) sharedShortcutManager = new ShortcutManager(getSharedScopeRegistry());
  return sharedShortcutManager;
}

/** Marks `id` as having an active subscriber in the shared shortcut manager. */
export function registerActiveShortcut(id: string): () => void {
  return getSharedShortcutManager().registerActiveShortcut(id);
}

/** Returns the set of currently active shortcut IDs in the shared shortcut manager. */
export function getActiveShortcutIds(): ReadonlySet<string> {
  return getSharedShortcutManager().getActiveShortcutIds();
}

/** Resets active shortcut registrations and scopes in the shared shortcut manager between unit tests. */
export function resetKeyboardShortcutsForTesting(): void {
  if (sharedShortcutManager) {
    sharedShortcutManager.resetForTesting();
  } else {
    getSharedScopeRegistry().resetScopes();
  }
}

export interface LustrousShortcutOptions {
  readonly id?: string;
  readonly keys: LustrousShortcutKeyInput;
  readonly enabled?: boolean;
  readonly onTrigger: (event: KeyboardEvent) => boolean | void;
  readonly priority?: number;
  readonly phase?: "capture" | "bubble";
  readonly allowInInput?: boolean;
  readonly allowRepeat?: boolean;
  readonly suppressWhenBlocked?: boolean;
  readonly scope?: LustrousShortcutScopeController | string;
  readonly manager?: ShortcutManager;
}

/** Lit reactive controller that binds a declarative keyboard shortcut within its enclosing `ShortcutScope`. */
export class LustrousShortcutController implements ReactiveController {
  private readonly host: ReactiveControllerHost & Partial<Node>;
  private options: LustrousShortcutOptions;
  private connected = false;
  private unregisterFn?: () => void;

  constructor(host: ReactiveControllerHost & Partial<Node>, options: LustrousShortcutOptions) {
    this.host = host;
    this.options = options;
    host.addController(this);
  }

  get enabled(): boolean {
    return this.options.enabled ?? true;
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.options = { ...this.options, enabled };
    this.syncRegistration();
  }

  update(patch: Partial<LustrousShortcutOptions>): void {
    this.options = { ...this.options, ...patch };
    this.syncRegistration();
  }

  hostConnected(): void {
    this.connected = true;
    this.syncRegistration();
  }

  hostDisconnected(): void {
    this.connected = false;
    this.unregisterFn?.();
    this.unregisterFn = undefined;
  }

  private resolveManager(): ShortcutManager {
    if (this.options.manager) return this.options.manager;
    if (
      this.options.scope instanceof LustrousShortcutScopeController &&
      this.options.scope.manager instanceof ShortcutManager
    ) {
      return this.options.scope.manager;
    }
    return getSharedShortcutManager();
  }

  private resolveScopeId(manager: ShortcutManager): string {
    if (typeof this.options.scope === "string") return this.options.scope;
    if (this.options.scope instanceof LustrousShortcutScopeController) {
      return this.options.scope.providedScopeId;
    }
    if (typeof Node !== "undefined" && this.host instanceof Node) {
      const ancestor = findEnclosingScope(this.host, manager.scopeRegistry);
      if (ancestor) return ancestor.providedScopeId;
    }
    return ROOT_SCOPE_ID;
  }

  private syncRegistration(): void {
    this.unregisterFn?.();
    this.unregisterFn = undefined;
    const isHostConnected =
      this.connected || (typeof this.host.isConnected === "boolean" ? this.host.isConnected : false);
    const hasKeys =
      typeof this.options.keys === "string"
        ? this.options.keys.trim().length > 0
        : this.options.keys.length > 0;
    if (!isHostConnected || !this.enabled || !hasKeys) return;

    const manager = this.resolveManager();
    this.unregisterFn = manager.registerShortcut({
      id: this.options.id,
      scopeId: () => this.resolveScopeId(manager),
      keys: this.options.keys,
      enabled: true,
      phase: this.options.phase ?? "bubble",
      priority: this.options.priority,
      allowInInput: this.options.allowInInput,
      allowRepeat: this.options.allowRepeat,
      suppressWhenBlocked: this.options.suppressWhenBlocked,
      onTrigger: (event) => this.options.onTrigger(event),
    });
  }
}

/** Lit reactive controller that subscribes to the set of currently active shortcut IDs in `ShortcutManager`. */
export class LustrousActiveShortcutsController<T extends string = string> implements ReactiveController {
  private readonly host: ReactiveControllerHost;
  private readonly manager: ShortcutManager;
  private unsub?: () => void;

  constructor(host: ReactiveControllerHost, manager: ShortcutManager = getSharedShortcutManager()) {
    this.host = host;
    this.manager = manager;
    host.addController(this);
  }

  get ids(): ReadonlySet<T> {
    return this.manager.getActiveShortcutIds() as ReadonlySet<T>;
  }

  hostConnected(): void {
    this.unsub = this.manager.subscribeActiveShortcuts(() => this.host.requestUpdate());
  }

  hostDisconnected(): void {
    this.unsub?.();
    this.unsub = undefined;
  }
}
