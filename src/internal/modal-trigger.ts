import type { ReactiveController, ReactiveControllerHost } from "lit";
import { isFocusable } from "./floating.js";

const NATIVE_ACTIVATABLE_ROLES = new Set([
  "button",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "tab",
  "switch",
  "checkbox",
  "radio",
  "treeitem",
]);

function isNativelyKeyboardTrigger(el: HTMLElement): boolean {
  const tag = el.localName;
  if (tag === "summary" || el.isContentEditable) return true;
  if (isFocusable(el as Element)) return true;
  const role = el.getAttribute("role")?.trim().toLowerCase();
  return Boolean(role && NATIVE_ACTIVATABLE_ROLES.has(role));
}

/**
 * Shared trigger-slot controller for modal overlays (`LustrousModal`, modal
 * `LustrousDialog`, and `LustrousKeyboardShortcutsModal`).
 *
 * Wires click-to-open and keyboard activation (`Enter` / `Space` when needed),
 * upgrades non-interactive triggers with `tabindex="0"` and `role="button"`,
 * stamps `aria-haspopup="dialog"`, exposes the bound trigger element for focus
 * restoration, and cleans up added attributes and listeners on unbind/disconnect.
 */
export class ModalTriggerController implements ReactiveController {
  private readonly onActivate: () => void;
  private triggerEl?: HTMLElement;
  private listenerAttached = false;
  private keyboardEnhanced = false;
  private addedTabIndex = false;
  private addedRole = false;
  private addedAriaLabel = false;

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

  private attachListeners(el: HTMLElement): void {
    if (this.listenerAttached) return;
    el.addEventListener("click", this.onTriggerClick);
    if (this.keyboardEnhanced) {
      el.addEventListener("keydown", this.onTriggerKeyDown);
    }
    this.listenerAttached = true;
  }

  private detachListeners(el: HTMLElement): void {
    if (!this.listenerAttached) return;
    el.removeEventListener("click", this.onTriggerClick);
    el.removeEventListener("keydown", this.onTriggerKeyDown);
    this.listenerAttached = false;
  }

  private restoreEnhancedAttrs(el: HTMLElement): void {
    if (this.addedTabIndex) {
      el.removeAttribute("tabindex");
      this.addedTabIndex = false;
    }
    if (this.addedRole) {
      el.removeAttribute("role");
      this.addedRole = false;
    }
    if (this.addedAriaLabel) {
      el.removeAttribute("aria-label");
      this.addedAriaLabel = false;
    }
    this.keyboardEnhanced = false;
  }

  /** Binds (or unbinds) a trigger element, wiring activation, keyboard semantics, and `aria-haspopup="dialog"`. */
  bind(el: HTMLElement | undefined): void {
    if (el === this.triggerEl && (this.listenerAttached || !el)) return;
    if (this.triggerEl) {
      this.detachListeners(this.triggerEl);
      this.restoreEnhancedAttrs(this.triggerEl);
    }
    this.triggerEl = el;
    if (el) {
      if (!isNativelyKeyboardTrigger(el)) {
        this.keyboardEnhanced = true;
        if (!el.hasAttribute("tabindex")) {
          el.setAttribute("tabindex", "0");
          this.addedTabIndex = true;
        }
        if (!el.hasAttribute("role")) {
          el.setAttribute("role", "button");
          this.addedRole = true;
        }
        if (!el.hasAttribute("aria-label") && !el.hasAttribute("aria-labelledby")) {
          const alt = el.getAttribute("alt")?.trim();
          if (alt) {
            el.setAttribute("aria-label", alt);
            this.addedAriaLabel = true;
          }
        }
      }
      this.attachListeners(el);
      el.setAttribute("aria-haspopup", "dialog");
    }
  }

  hostConnected(): void {
    if (this.triggerEl && !this.listenerAttached) {
      this.attachListeners(this.triggerEl);
    }
  }

  hostDisconnected(): void {
    if (this.triggerEl && this.listenerAttached) {
      this.detachListeners(this.triggerEl);
    }
  }

  private readonly onTriggerClick = (): void => {
    if (!(this.triggerEl as (HTMLElement & { disabled?: boolean }) | undefined)?.disabled) {
      this.onActivate();
    }
  };

  private readonly onTriggerKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.repeat) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    if ((this.triggerEl as (HTMLElement & { disabled?: boolean }) | undefined)?.disabled) return;
    e.preventDefault();
    this.onActivate();
  };
}
