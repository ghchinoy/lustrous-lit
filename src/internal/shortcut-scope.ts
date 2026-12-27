import type { ReactiveController, ReactiveControllerHost } from "lit";
import { hasOpenModal, hasRegisteredExternalModal } from "./modal-registry.js";

export const ROOT_SCOPE_ID = "root";
export const LUSTROUS_SHORTCUT_SCOPE_ATTR = "data-lustrous-shortcut-scope";

export type ScopeIdSource = string | (() => string);

interface ActiveScopeEntry {
  readonly id: string;
  readonly parentId: ScopeIdSource;
  readonly order: number;
}

export interface EventDispatchState {
  topScopeId?: string;
  hasExternalModal?: boolean;
  claimed: boolean;
  claimedBy?: symbol;
}

export interface ShortcutScopeManagerLike {
  readonly scopeRegistry: ShortcutScopeRegistry;
}

export type BlockingEscapeChecker = (scopeId: string, resolvedEvent?: Event) => boolean;

function resolveScopeSource(source: ScopeIdSource): string {
  return typeof source === "function" ? source() : source;
}

export function isComposingKeyboardEvent(event?: Event): boolean {
  return event instanceof KeyboardEvent && (event.isComposing || event.keyCode === 229);
}

export function flatParent(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) return node.assignedSlot;
  if (node.parentNode) return node.parentNode;
  if (typeof ShadowRoot !== "undefined" && node instanceof ShadowRoot) return node.host;
  return null;
}

export function isOpenModalCandidate(modal: Element, excludeManaged: boolean): boolean {
  if (modal.hasAttribute("data-closed")) return false;
  if (typeof HTMLDialogElement !== "undefined" && modal instanceof HTMLDialogElement && !modal.open) return false;
  if (modal.hasAttribute("popover") && !modal.matches(":popover-open")) return false;
  if (excludeManaged && modal.hasAttribute(LUSTROUS_SHORTCUT_SCOPE_ATTR)) return false;
  if (modal.querySelector("nav") || modal.closest("nav")) return false;
  const root = modal.getRootNode();
  if (typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot && root.host.localName === "lustrous-sidebar-drawer") {
    return false;
  }
  return true;
}

function isModalElementMatch(node: unknown, excludeManaged: boolean): boolean {
  if (!(node instanceof Element)) return false;
  if (!node.matches('[aria-modal="true"], dialog[open]')) return false;
  return isOpenModalCandidate(node, excludeManaged);
}

function hasModalInActiveChain(excludeManaged: boolean): boolean {
  if (typeof document === "undefined") return false;
  let active: Element | null = document.activeElement;
  let deepest: Element | null = null;
  while (active) {
    if (isModalElementMatch(active, excludeManaged)) return true;
    deepest = active;
    active = active.shadowRoot?.activeElement ?? null;
  }
  for (let n: Node | null = deepest ? flatParent(deepest) : null; n; n = flatParent(n)) {
    if (isModalElementMatch(n, excludeManaged)) return true;
  }
  return false;
}

/**
 * O(depth) event-aware external modal check: checks O(1) registered external modals,
 * `event.composedPath()`, and the focused `activeElement` shadow ancestry without
 * crawling the document or shadow roots.
 */
export function hasExternalOpenModalForEvent(event?: Event): boolean {
  if (typeof document === "undefined") return false;
  if (hasRegisteredExternalModal((el) => isOpenModalCandidate(el, true), document)) {
    return true;
  }
  if (event && typeof event.composedPath === "function") {
    for (const node of event.composedPath()) {
      if (isModalElementMatch(node, true)) return true;
    }
  }
  return hasModalInActiveChain(true);
}

/** Checks whether a blocking modal or `<dialog open>` is present outside Lustrous's shortcut scope stack. */
export function hasExternalOpenModalDialog(): boolean {
  return hasExternalOpenModalForEvent();
}

/** Checks whether any blocking modal or `<dialog open>` is open in the document (excluding navigation drawers). */
export function hasOpenModalDialog(): boolean {
  if (typeof document === "undefined") return false;
  if (hasOpenModal(document)) return true;
  if (hasRegisteredExternalModal((el) => isOpenModalCandidate(el, false), document)) return true;
  return hasModalInActiveChain(false);
}

/**
 * Lightweight, side-effect-free overlay scope stack and Escape layering coordinator.
 * Used directly by standalone overlays (`lustrous-modal`, `lustrous-tooltip`, `lustrous-select`,
 * `lustrous-side-panel`, `lustrous-popover`, `lustrous-menu`) so bundlers can tree-shake
 * `ShortcutManager` when keyboard shortcuts are unused.
 */
export class ShortcutScopeRegistry {
  private readonly activeScopes = new Map<string, ActiveScopeEntry>();
  private readonly scopeListeners = new Set<() => void>();
  private readonly eventStates = new WeakMap<Event, EventDispatchState>();
  private nextScopeOrder = 0;
  private isListeningOnWindow = false;
  private externalWindowListenerCount = 0;
  private activeEscapeEvent?: KeyboardEvent;
  private clearEscapeTimer?: ReturnType<typeof setTimeout>;
  private blockingEscapeChecker?: BlockingEscapeChecker;

  private readonly handleCaptureKeyDown = (event: KeyboardEvent): void => {
    this.trackActiveEscapeEvent(event);
  };

  /** @internal Connects a `ShortcutManager` Escape-registration checker to this scope stack. */
  setBlockingEscapeChecker(checker?: BlockingEscapeChecker): void {
    this.blockingEscapeChecker = checker;
  }

  /** @internal Notifies the registry when a composing `ShortcutManager` owns the window capture listener. */
  setExternalWindowListenerActive(active: boolean): void {
    this.externalWindowListenerCount = Math.max(0, this.externalWindowListenerCount + (active ? 1 : -1));
    this.syncWindowListeners();
  }

  get activeScopeCount(): number {
    return this.activeScopes.size;
  }

  activateScope(id: string, parentId: ScopeIdSource = ROOT_SCOPE_ID): () => void {
    this.nextScopeOrder += 1;
    this.activeScopes.set(id, { id, parentId, order: this.nextScopeOrder });
    this.syncWindowListeners();
    this.notifyScopeListeners();

    let deactivated = false;
    return () => {
      if (deactivated) return;
      deactivated = true;
      if (this.activeScopes.delete(id)) {
        this.syncWindowListeners();
        this.notifyScopeListeners();
      }
    };
  }

  hasActiveScope(id: string): boolean {
    return this.activeScopes.has(id);
  }

  getTopScopeId(): string {
    if (this.activeScopes.size === 0) return ROOT_SCOPE_ID;

    const resolvedParents = new Map<string, string>();
    for (const [id, entry] of this.activeScopes) {
      const p = resolveScopeSource(entry.parentId);
      resolvedParents.set(id, p === id ? ROOT_SCOPE_ID : p);
    }

    const VISITING = -2;
    const INVALID = -1;
    const chainMaxOrders = new Map<string, number>();
    let validCount = 0;

    for (const id of this.activeScopes.keys()) {
      if (chainMaxOrders.has(id)) continue;

      const path: string[] = [];
      let currentId = id;
      let parentMaxOrder = INVALID;

      while (true) {
        const cached = chainMaxOrders.get(currentId);
        if (cached !== undefined) {
          parentMaxOrder = cached === VISITING ? INVALID : cached;
          break;
        }
        if (!this.activeScopes.has(currentId)) {
          parentMaxOrder = INVALID;
          break;
        }
        chainMaxOrders.set(currentId, VISITING);
        path.push(currentId);

        const parentId = resolvedParents.get(currentId) ?? ROOT_SCOPE_ID;
        if (parentId === ROOT_SCOPE_ID) {
          parentMaxOrder = 0;
          break;
        }
        currentId = parentId;
      }

      for (let i = path.length - 1; i >= 0; i -= 1) {
        const nodeId = path[i]!;
        if (parentMaxOrder === INVALID) {
          chainMaxOrders.set(nodeId, INVALID);
        } else {
          const entry = this.activeScopes.get(nodeId)!;
          parentMaxOrder = entry.order > parentMaxOrder ? entry.order : parentMaxOrder;
          chainMaxOrders.set(nodeId, parentMaxOrder);
          validCount += 1;
        }
      }
    }

    if (validCount === 0) return ROOT_SCOPE_ID;

    const parentIdsWithChildren = new Set<string>();
    for (const [id, chainMaxOrder] of chainMaxOrders) {
      if (chainMaxOrder !== INVALID) {
        parentIdsWithChildren.add(resolvedParents.get(id) ?? ROOT_SCOPE_ID);
      }
    }

    let bestScopeId = ROOT_SCOPE_ID;
    let bestOrder = -1;
    let bestEntryOrder = -1;

    for (const [id, entry] of this.activeScopes) {
      const chainMaxOrder = chainMaxOrders.get(id) ?? INVALID;
      if (chainMaxOrder === INVALID || parentIdsWithChildren.has(id)) continue;
      if (
        chainMaxOrder > bestOrder ||
        (chainMaxOrder === bestOrder && entry.order > bestEntryOrder)
      ) {
        bestOrder = chainMaxOrder;
        bestEntryOrder = entry.order;
        bestScopeId = id;
      }
    }

    return bestScopeId;
  }

  subscribeScopes(listener: () => void): () => void {
    this.scopeListeners.add(listener);
    return () => {
      this.scopeListeners.delete(listener);
    };
  }

  trackActiveEscapeEvent(event: KeyboardEvent): void {
    if (event.key !== "Escape" || this.activeScopes.size === 0) return;
    if (this.activeEscapeEvent === event) return;
    this.activeEscapeEvent = event;
    clearTimeout(this.clearEscapeTimer);
    this.clearEscapeTimer = setTimeout(() => {
      if (this.activeEscapeEvent === event) this.activeEscapeEvent = undefined;
    }, 0);
  }

  getEventState(event: Event): EventDispatchState | undefined {
    return this.eventStates.get(event);
  }

  ensureEventState(event: Event): EventDispatchState {
    const existing = this.eventStates.get(event);
    if (existing) return existing;
    const created: EventDispatchState = { claimed: false };
    this.eventStates.set(event, created);
    if (event instanceof KeyboardEvent) {
      this.trackActiveEscapeEvent(event);
    }
    return created;
  }

  getEventTopScopeId(state: EventDispatchState): string {
    if (state.topScopeId === undefined) {
      state.topScopeId = this.getTopScopeId();
    }
    return state.topScopeId;
  }

  getEventHasExternalModal(state: EventDispatchState, event?: Event): boolean {
    if (state.hasExternalModal === undefined) {
      state.hasExternalModal = hasExternalOpenModalForEvent(event);
    }
    return state.hasExternalModal;
  }

  canScopeHandleEscape(
    scopeId: string,
    event?: Event,
    options?: { readonly ignoreScopeRegistrations?: boolean; readonly claimToken?: symbol },
  ): boolean {
    const resolvedEvent =
      event instanceof KeyboardEvent ? event : (this.activeEscapeEvent ?? event);
    const state = resolvedEvent ? this.ensureEventState(resolvedEvent) : undefined;

    if (state?.claimed) {
      return Boolean(options?.claimToken && state.claimedBy === options.claimToken);
    }

    if (isComposingKeyboardEvent(resolvedEvent)) {
      return false;
    }

    const topScopeId = state ? this.getEventTopScopeId(state) : this.getTopScopeId();
    if (topScopeId !== scopeId) {
      return false;
    }

    const hasExternalModal = state
      ? this.getEventHasExternalModal(state, resolvedEvent)
      : hasExternalOpenModalForEvent(resolvedEvent);
    if (hasExternalModal) {
      return false;
    }

    if (!options?.ignoreScopeRegistrations && this.blockingEscapeChecker?.(scopeId, resolvedEvent)) {
      return false;
    }

    if (state) {
      state.claimed = true;
      state.claimedBy = options?.claimToken;
    }
    return true;
  }

  resetScopes(): void {
    const hadActiveScopes = this.activeScopes.size > 0;
    clearTimeout(this.clearEscapeTimer);
    this.activeEscapeEvent = undefined;
    this.activeScopes.clear();
    this.syncWindowListeners();
    if (hadActiveScopes) this.notifyScopeListeners();
  }

  private notifyScopeListeners(): void {
    for (const listener of this.scopeListeners) listener();
  }

  private syncWindowListeners(): void {
    if (typeof window === "undefined") return;
    const shouldListen = this.activeScopes.size > 0 && this.externalWindowListenerCount === 0;
    if (shouldListen && !this.isListeningOnWindow) {
      window.addEventListener("keydown", this.handleCaptureKeyDown, true);
      this.isListeningOnWindow = true;
    } else if (!shouldListen && this.isListeningOnWindow) {
      window.removeEventListener("keydown", this.handleCaptureKeyDown, true);
      this.isListeningOnWindow = false;
    }
  }
}

let sharedScopeRegistry: ShortcutScopeRegistry | undefined;

export function getSharedScopeRegistry(): ShortcutScopeRegistry {
  if (!sharedScopeRegistry) sharedScopeRegistry = new ShortcutScopeRegistry();
  return sharedScopeRegistry;
}

let nextManagedScopeId = 0;
function createManagedScopeId(): string {
  nextManagedScopeId += 1;
  return `lustrous-scope-${nextManagedScopeId}`;
}

const hostScopes = new WeakMap<Node, Set<LustrousShortcutScopeController>>();

export function findEnclosingScope(
  startNode: Node | null,
  registry: ShortcutScopeRegistry,
  exclude?: LustrousShortcutScopeController,
): LustrousShortcutScopeController | undefined {
  for (let n: Node | null = startNode; n; n = flatParent(n)) {
    const set = hostScopes.get(n);
    if (!set || set.size === 0) continue;
    let candidate: LustrousShortcutScopeController | undefined;
    for (const ctrl of set) {
      if (ctrl !== exclude && ctrl.registry === registry && ctrl.active) {
        candidate = ctrl;
      }
    }
    if (candidate) return candidate;
  }
  return undefined;
}

export interface LustrousShortcutScopeOptions {
  readonly active?: boolean;
  readonly parent?: LustrousShortcutScopeController | string;
  readonly manager?: ShortcutScopeManagerLike;
  readonly ignoreScopeRegistrations?: boolean;
  readonly reactive?: boolean;
}

/**
 * Lit reactive controller that pushes an overlay layer onto the Lustrous shortcut scope stack
 * while `active` is true. Automatically attached by Lustrous overlays (`lustrous-modal`,
 * `lustrous-dialog`, `lustrous-bottom-sheet`, lightboxes, `lustrous-menu`, `lustrous-popover`,
 * and takeover `lustrous-side-panel`).
 */
export class LustrousShortcutScopeController implements ReactiveController {
  readonly scopeId = createManagedScopeId();
  readonly registry: ShortcutScopeRegistry;
  readonly manager?: ShortcutScopeManagerLike;
  private readonly host: ReactiveControllerHost & Partial<Node>;
  private readonly parentOption?: LustrousShortcutScopeController | string;
  private readonly ignoreScopeRegistrations: boolean;
  private readonly reactive: boolean;
  private readonly claimToken = Symbol("scope-escape-claim");
  private _active: boolean;
  private connected = false;
  private deactivateFn?: () => void;
  private unsubScopes?: () => void;

  constructor(host: ReactiveControllerHost & Partial<Node>, options: LustrousShortcutScopeOptions = {}) {
    this.host = host;
    this._active = options.active ?? true;
    this.parentOption = options.parent;
    this.manager =
      options.manager ??
      (options.parent instanceof LustrousShortcutScopeController ? options.parent.manager : undefined);
    this.registry =
      options.manager?.scopeRegistry ??
      (options.parent instanceof LustrousShortcutScopeController
        ? options.parent.registry
        : getSharedScopeRegistry());
    this.ignoreScopeRegistrations = options.ignoreScopeRegistrations ?? false;
    this.reactive = options.reactive ?? false;
    host.addController(this);
  }

  get active(): boolean {
    return this._active;
  }

  setActive(active: boolean): void {
    if (this._active === active) return;
    this._active = active;
    this.syncActivation();
  }

  get providedScopeId(): string {
    return this._active ? this.scopeId : this.resolveParentScopeId();
  }

  get isTopScope(): boolean {
    return this.registry.getTopScopeId() === this.providedScopeId;
  }

  canHandleEscape(event?: Event): boolean {
    return this.registry.canScopeHandleEscape(this.providedScopeId, event, {
      ignoreScopeRegistrations: !this._active || this.ignoreScopeRegistrations,
      claimToken: this.claimToken,
    });
  }

  hostConnected(): void {
    this.connected = true;
    if (typeof Node !== "undefined" && this.host instanceof Node) {
      let set = hostScopes.get(this.host);
      if (!set) {
        set = new Set();
        hostScopes.set(this.host, set);
      }
      set.add(this);
    }
    if (this.reactive) {
      this.unsubScopes = this.registry.subscribeScopes(() => this.host.requestUpdate());
    }
    this.syncActivation();
  }

  hostDisconnected(): void {
    this.connected = false;
    this.unsubScopes?.();
    this.unsubScopes = undefined;
    this.deactivateFn?.();
    this.deactivateFn = undefined;
    if (typeof Node !== "undefined" && this.host instanceof Node) {
      const set = hostScopes.get(this.host);
      set?.delete(this);
      if (set?.size === 0) hostScopes.delete(this.host);
    }
  }

  private resolveParentScopeId(): string {
    if (typeof this.parentOption === "string") return this.parentOption;
    if (this.parentOption instanceof LustrousShortcutScopeController) {
      return this.parentOption.providedScopeId;
    }
    if (typeof Node !== "undefined" && this.host instanceof Node) {
      const ancestor = findEnclosingScope(this.host, this.registry, this);
      if (ancestor) return ancestor.providedScopeId;
    }
    return ROOT_SCOPE_ID;
  }

  private syncActivation(): void {
    const isHostConnected =
      this.connected || (typeof this.host.isConnected === "boolean" ? this.host.isConnected : false);
    if (this._active && isHostConnected) {
      if (!this.deactivateFn) {
        if (typeof Node !== "undefined" && this.host instanceof Node) {
          let set = hostScopes.get(this.host);
          if (!set) {
            set = new Set();
            hostScopes.set(this.host, set);
          }
          set.add(this);
        }
        this.deactivateFn = this.registry.activateScope(this.scopeId, () =>
          this.resolveParentScopeId(),
        );
      }
    } else if (this.deactivateFn) {
      this.deactivateFn();
      this.deactivateFn = undefined;
    }
  }
}
