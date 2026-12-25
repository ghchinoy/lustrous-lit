import { nothing, type ReactiveController, type ReactiveControllerHost } from "lit";

export interface ScrollOverflowState {
  readonly canScrollX: boolean;
  readonly canScrollY: boolean;
  readonly maxX: number;
  readonly maxY: number;
}

export interface LustrousScrollFocusTarget {
  /** Returns the scroll container element (or null/undefined when unmounted). */
  readonly getElement: () => HTMLElement | null | undefined;
  /** Optional extra elements (such as inner content wrappers) whose size changes affect overflow. */
  readonly getContentElements?: () => Iterable<Element | null | undefined>;
}

export type LustrousScrollFocusTargetInput =
  | (() => HTMLElement | null | undefined)
  | LustrousScrollFocusTarget;

export interface LustrousScrollFocusOptions<K extends string = string> {
  /** Map of logical keys to target scroll containers. */
  readonly targets: Record<K, LustrousScrollFocusTargetInput>;
  /** Optional predicate gating observation & measurement (e.g. `() => this.open` on overlays). */
  readonly active?: () => boolean;
  /** Pixel threshold treated as no overflow (defaults to `1`, or a getter such as `() => this.edgeThreshold`). */
  readonly threshold?: number | (() => number);
  /** Optional callback invoked after each measurement pass. */
  readonly onMeasure?: (states: Record<K, ScrollOverflowState>) => void;
}

const EMPTY_STATE: ScrollOverflowState = Object.freeze({
  canScrollX: false,
  canScrollY: false,
  maxX: 0,
  maxY: 0,
});

function isScrollableOverflow(value: string): boolean {
  return value === "auto" || value === "scroll";
}

/**
 * Shared `:focus-visible` inset focus ring CSS for keyboard-focusable scroll containers.
 * Uses existing Lustrous focus ring tokens (`--lustrous-focus-ring-width`, `--lustrous-focus-ring-color`,
 * `--lustrous-focus-ring-inset-offset`) plus `Highlight` in `forced-colors: active`.
 */
export function scrollFocusRingCss(...selectors: string[]): string {
  const base = selectors.join(", ");
  const focusVisible = selectors.map((s) => `${s}:focus-visible`).join(", ");
  return `
${base} {
  outline: none;
}
${focusVisible} {
  outline: var(--lustrous-focus-ring-width) solid var(--lustrous-focus-ring-color);
  outline-offset: var(--lustrous-focus-ring-inset-offset);
}
@media (forced-colors: active) {
  ${focusVisible} {
    outline-color: Highlight;
  }
}`;
}

/**
 * Shared Lit `ReactiveController` that observes one or more scroll containers with `ResizeObserver`,
 * tracks vertical and horizontal overflow along `auto` / `scroll` axes, and drives conditional
 * `tabindex="0"` for WCAG 2.2 SC 2.1.1 keyboard scrollability without adding tab stops when content fits.
 */
export class LustrousScrollFocusController<K extends string = string> implements ReactiveController {
  private readonly host: ReactiveControllerHost;
  private readonly options: LustrousScrollFocusOptions<K>;
  private readonly keys: readonly K[];
  private readonly states: Record<K, ScrollOverflowState>;
  private readonly observed = new Set<Element>();
  private ro?: ResizeObserver;
  private measureRaf = 0;
  private selfUpdating = false;
  private targetsDirty = true;

  constructor(host: ReactiveControllerHost, options: LustrousScrollFocusOptions<K>) {
    this.host = host;
    this.options = options;
    this.keys = Object.keys(options.targets) as K[];
    const initial = {} as Record<K, ScrollOverflowState>;
    for (const key of this.keys) {
      initial[key] = EMPTY_STATE;
    }
    this.states = initial;
    this.host.addController(this);
  }

  /** Whether the target overflows horizontally on an `auto` or `scroll` axis. */
  canScrollX(key: K): boolean {
    return this.states[key]?.canScrollX ?? false;
  }

  /** Whether the target overflows vertically on an `auto` or `scroll` axis. */
  canScrollY(key: K): boolean {
    return this.states[key]?.canScrollY ?? false;
  }

  /** Whether the target overflows on either scrollable axis. */
  isScrollable(key: K): boolean {
    const state = this.states[key];
    return Boolean(state && (state.canScrollX || state.canScrollY));
  }

  /** Returns `"0"` when the target is scrollable, or Lit's `nothing` to omit `tabindex`. */
  tabIndex(key: K): "0" | typeof nothing {
    return this.isScrollable(key) ? "0" : nothing;
  }

  /** Returns the latest measured overflow state for `key`. */
  getState(key: K): ScrollOverflowState {
    return this.states[key] ?? EMPTY_STATE;
  }

  hostUpdated(): void {
    if (this.selfUpdating) {
      this.selfUpdating = false;
      return;
    }
    if (!this.isActive()) {
      this.deactivate();
      return;
    }
    this.targetsDirty = true;
    this.scheduleMeasure();
  }

  hostDisconnected(): void {
    this.selfUpdating = false;
    this.targetsDirty = true;
    this.deactivate();
  }

  private isActive(): boolean {
    return this.options.active ? this.options.active() : true;
  }

  private deactivate(): void {
    this.cancelScheduledMeasure();
    if (this.ro) {
      this.ro.disconnect();
      this.ro = undefined;
      this.observed.clear();
    }
  }

  /** Schedules a measurement pass on the next animation frame (coalescing repeated updates). */
  scheduleMeasure(syncTargets = true): void {
    if (syncTargets) this.targetsDirty = true;
    if (!this.isActive()) {
      this.deactivate();
      return;
    }
    if (typeof requestAnimationFrame !== "function") return;
    if (this.measureRaf) return;
    this.measureRaf = requestAnimationFrame(() => {
      this.measureRaf = 0;
      this.measure();
    });
  }

  /** Syncs `ResizeObserver` targets (when dirty) and re-measures vertical/horizontal overflow immediately. */
  measure(): void {
    if (!this.isActive()) {
      this.deactivate();
      return;
    }
    if (typeof getComputedStyle !== "function") return;
    if (this.targetsDirty || !this.ro) {
      this.syncObservedElements();
      this.targetsDirty = false;
    }

    const threshold = this.resolveThreshold();
    let changed = false;

    for (const key of this.keys) {
      const el = this.resolveElement(this.options.targets[key]);
      const prev = this.states[key];
      let next: ScrollOverflowState = EMPTY_STATE;

      if (el && el.isConnected) {
        const style = getComputedStyle(el);
        const scrollsY = isScrollableOverflow(style.overflowY);
        const scrollsX = isScrollableOverflow(style.overflowX);
        const maxY = Math.max(0, el.scrollHeight - el.clientHeight);
        const maxX = Math.max(0, el.scrollWidth - el.clientWidth);
        next = {
          canScrollX: scrollsX && maxX > threshold,
          canScrollY: scrollsY && maxY > threshold,
          maxX,
          maxY,
        };
      }

      if (next.canScrollX !== prev.canScrollX || next.canScrollY !== prev.canScrollY) {
        changed = true;
      }
      this.states[key] = next;
    }

    this.options.onMeasure?.(this.states);
    if (changed) {
      this.selfUpdating = true;
      this.host.requestUpdate();
    }
  }

  private cancelScheduledMeasure(): void {
    if (this.measureRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.measureRaf);
    }
    this.measureRaf = 0;
  }

  private resolveThreshold(): number {
    const raw = typeof this.options.threshold === "function" ? this.options.threshold() : this.options.threshold;
    if (raw === undefined || !Number.isFinite(raw)) return 1;
    return Math.max(0, raw);
  }

  private resolveElement(target: LustrousScrollFocusTargetInput): HTMLElement | null | undefined {
    return typeof target === "function" ? target() : target.getElement();
  }

  private syncObservedElements(): void {
    if (typeof ResizeObserver !== "function") return;

    const desired = new Set<Element>();
    for (const key of this.keys) {
      const target = this.options.targets[key];
      const el = this.resolveElement(target);
      if (!el || !el.isConnected) continue;
      desired.add(el);

      if (typeof target !== "function" && target.getContentElements) {
        for (const extra of target.getContentElements()) {
          if (extra && extra.isConnected) desired.add(extra);
        }
      }

      // Observe direct children (and assigned elements of direct <slot>s, since <slot> uses display: contents)
      // so content growth inside fixed-height scroll containers still triggers re-measurement.
      for (const child of el.children) {
        if (typeof HTMLSlotElement !== "undefined" && child instanceof HTMLSlotElement) {
          for (const assigned of child.assignedElements({ flatten: true })) {
            if (assigned.isConnected) desired.add(assigned);
          }
        } else if (child.isConnected) {
          desired.add(child);
        }
      }
    }

    if (desired.size === 0) {
      if (this.ro) {
        this.ro.disconnect();
        this.ro = undefined;
        this.observed.clear();
      }
      return;
    }

    if (!this.ro) {
      this.ro = new ResizeObserver(() => this.scheduleMeasure(false));
    }

    for (const prev of this.observed) {
      if (!desired.has(prev)) {
        this.ro.unobserve(prev);
        this.observed.delete(prev);
      }
    }
    for (const next of desired) {
      if (!this.observed.has(next)) {
        this.ro.observe(next);
        this.observed.add(next);
      }
    }
  }
}
