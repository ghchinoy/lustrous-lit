import type { ReactiveController, ReactiveControllerHost } from "lit";

/**
 * Shared trigger-slot controller for modal overlays (`LustrousModal`, modal
 * `LustrousDialog`, and `LustrousKeyboardShortcutsModal`).
 *
 * Wires click-to-open, stamps `aria-haspopup="dialog"`, exposes the bound trigger
 * element for focus restoration, and cleans up click listeners on slot change or
 * host disconnect.
 */
export class ModalTriggerController implements ReactiveController {
  private readonly onActivate: () => void;
  private triggerEl?: HTMLElement;
  private listenerAttached = false;

  constructor(host: ReactiveControllerHost & HTMLElement, onActivate: () => void) {
    this.onActivate = onActivate;
    host.addController(this);
  }

  /** Currently bound element assigned to `<slot name="trigger">`, if any. */
  get trigger(): HTMLElement | undefined {
    return this.triggerEl;
  }

  /** Slotchange handler for `<slot name="trigger">`. */
  readonly handleSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    const el = slot?.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
    this.bind(el);
  };

  /** Binds (or unbinds) a trigger element, wiring click activation and `aria-haspopup="dialog"`. */
  bind(el: HTMLElement | undefined): void {
    if (el === this.triggerEl && (this.listenerAttached || !el)) return;
    if (this.triggerEl && this.listenerAttached) {
      this.triggerEl.removeEventListener("click", this.onTriggerClick);
      this.listenerAttached = false;
    }
    this.triggerEl = el;
    if (el) {
      el.addEventListener("click", this.onTriggerClick);
      this.listenerAttached = true;
      el.setAttribute("aria-haspopup", "dialog");
    }
  }

  hostConnected(): void {
    if (this.triggerEl && !this.listenerAttached) {
      this.triggerEl.addEventListener("click", this.onTriggerClick);
      this.listenerAttached = true;
    }
  }

  hostDisconnected(): void {
    if (this.triggerEl && this.listenerAttached) {
      this.triggerEl.removeEventListener("click", this.onTriggerClick);
      this.listenerAttached = false;
    }
  }

  private readonly onTriggerClick = (): void => {
    if (!(this.triggerEl as (HTMLElement & { disabled?: boolean }) | undefined)?.disabled) {
      this.onActivate();
    }
  };
}
