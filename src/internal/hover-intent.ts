import type { ReactiveController, ReactiveControllerHost } from "lit";

/** Default grace period for the pointer to cross the gap between trigger and overlay surface, ms. */
export const HOVER_BRIDGE_MS = 150;

export interface HoverIntentOptions {
  /** Delay in ms before opening on pointer enter. */
  readonly openDelay: () => number;
  /** Additional delay in ms before closing on pointer leave (added to `bridgeDelay`). */
  readonly closeDelay?: () => number;
  /** Grace period in ms for crossing the gap between trigger and surface. @default 150 */
  readonly bridgeDelay?: number;
  /** Whether the overlay is currently eligible to open on hover. */
  readonly canOpen: () => boolean;
  /** Whether the overlay is currently eligible to close on hover leave. */
  readonly canClose: () => boolean;
  /** Returns true when keyboard focus is inside the overlay (or its trigger, if applicable) and should keep it open. */
  readonly isFocusInside?: () => boolean;
  /** Callback invoked to open the overlay. */
  readonly onOpen: (event?: Event) => void;
  /** Callback invoked to close the overlay. */
  readonly onClose: (event?: Event) => void;
}

/**
 * Shared Lit ReactiveController coordinating WCAG 2.2 SC 1.4.13 hover intent
 * (open delay, 150ms hover bridge, trigger/surface pointer tracking, and focus persistence)
 * across `lustrous-tooltip`, `lustrous-popover`, and `lustrous-menu`.
 */
export class HoverIntentController implements ReactiveController {
  private readonly host: ReactiveControllerHost;
  private readonly options: HoverIntentOptions;
  private openTimer?: ReturnType<typeof setTimeout>;
  private closeTimer?: ReturnType<typeof setTimeout>;
  private pointerOverTrigger = false;
  private pointerOverSurface = false;

  constructor(host: ReactiveControllerHost, options: HoverIntentOptions) {
    this.host = host;
    this.options = options;
    this.host.addController(this);
  }

  /** Whether the pointer is currently over either the trigger or the overlay surface. */
  get isPointerInside(): boolean {
    return this.pointerOverTrigger || this.pointerOverSurface;
  }

  hostDisconnected(): void {
    this.reset();
  }

  /** Clears any pending open or close timers without altering pointer state. */
  cancel(): void {
    this.clearOpenTimer();
    this.clearCloseTimer();
  }

  /** Clears all timers and resets pointer-tracking flags (e.g. on Escape or programmatic close). */
  reset(): void {
    this.cancel();
    this.pointerOverTrigger = false;
    this.pointerOverSurface = false;
  }

  onTriggerEnter(event?: Event): void {
    this.pointerOverTrigger = true;
    this.clearCloseTimer();
    this.clearOpenTimer();
    if (!this.options.canOpen()) return;
    const delay = Math.max(0, this.options.openDelay());
    if (delay > 0) {
      this.openTimer = setTimeout(() => {
        this.openTimer = undefined;
        if (this.pointerOverTrigger && this.options.canOpen()) {
          this.options.onOpen(event);
        }
      }, delay);
    } else {
      this.options.onOpen(event);
    }
  }

  onTriggerLeave(event?: Event): void {
    this.pointerOverTrigger = false;
    this.clearOpenTimer();
    this.scheduleClose(event);
  }

  onSurfaceEnter(): void {
    this.pointerOverSurface = true;
    this.clearCloseTimer();
  }

  onSurfaceLeave(event?: Event): void {
    this.pointerOverSurface = false;
    this.scheduleClose(event);
  }

  /** Cancels any pending hover-close timer when keyboard focus enters the overlay. */
  notifyFocusIn(): void {
    this.clearCloseTimer();
  }

  private scheduleClose(event?: Event): void {
    this.clearCloseTimer();
    if (this.isPointerInside) return;
    if (!this.options.canClose()) return;
    if (this.options.isFocusInside?.()) return;
    const bridge = this.options.bridgeDelay ?? HOVER_BRIDGE_MS;
    const extra = Math.max(0, this.options.closeDelay?.() ?? 0);
    const total = extra + bridge;
    this.closeTimer = setTimeout(() => {
      this.closeTimer = undefined;
      if (this.isPointerInside) return;
      if (this.options.isFocusInside?.()) return;
      if (!this.options.canClose()) return;
      this.options.onClose(event);
    }, total);
  }

  private clearOpenTimer(): void {
    if (this.openTimer !== undefined) {
      clearTimeout(this.openTimer);
      this.openTimer = undefined;
    }
  }

  private clearCloseTimer(): void {
    if (this.closeTimer !== undefined) {
      clearTimeout(this.closeTimer);
      this.closeTimer = undefined;
    }
  }
}
