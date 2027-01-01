import type { ReactiveController, ReactiveControllerHost } from "lit";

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

/**
 * Matches native and Lustrous interactive controls regardless of `disabled` or
 * `tabindex="-1"`, so disabled controls and interactive wrappers are never
 * upgraded into active `role="button" tabindex="0"` triggers.
 */
const INTERACTIVE_CONTROL_SELECTOR = [
  "button",
  "a[href]",
  "area[href]",
  "input",
  "select",
  "textarea",
  "summary",
  "[tabindex]",
  "[contenteditable]:not([contenteditable='false'])",
  "lustrous-button",
  "lustrous-split-button",
  "lustrous-icon-button",
  "lustrous-sidebar-icon-button",
  "lustrous-text-input",
  "lustrous-text-area",
  "lustrous-search-bar",
  "lustrous-select",
  "lustrous-checkbox",
  "lustrous-radio",
  "lustrous-switch:not([decorative])",
  "lustrous-pressable",
  "lustrous-togglable-button",
  "lustrous-togglable-icon-button",
  "lustrous-segmented-control",
  "lustrous-link",
  ...[...NATIVE_ACTIVATABLE_ROLES].map((r) => `[role="${r}"]`),
].join(", ");

function isInteractiveControl(el: HTMLElement): boolean {
  if (el.isContentEditable) return true;
  if (el.matches(INTERACTIVE_CONTROL_SELECTOR)) return true;
  const role = el.getAttribute("role")?.trim().toLowerCase();
  return Boolean(role && NATIVE_ACTIVATABLE_ROLES.has(role));
}

function isDisabledControl(el: HTMLElement | null | undefined): boolean {
  if (!el) return false;
  return (
    Boolean((el as HTMLElement & { disabled?: boolean }).disabled) ||
    el.hasAttribute("disabled") ||
    el.getAttribute("aria-disabled")?.trim().toLowerCase() === "true"
  );
}

function findInteractiveDescendant(el: HTMLElement): HTMLElement | undefined {
  return el.querySelector<HTMLElement>(INTERACTIVE_CONTROL_SELECTOR) ?? undefined;
}

/**
 * Shared trigger-slot controller for modal overlays (`LustrousModal`, modal
 * `LustrousDialog`, and `LustrousKeyboardShortcutsModal`).
 *
 * Wires click-to-open and keyboard activation (`Enter` / `Space` when needed),
 * upgrades plain non-interactive triggers with `tabindex="0"` and `role="button"`
 * without nesting interactive wrappers or overriding disabled controls, stamps
 * `aria-haspopup="dialog"` on the interactive target, exposes the bound trigger
 * element for focus restoration, and cleans up added attributes and listeners on
 * unbind/disconnect.
 */
export class ModalTriggerController implements ReactiveController {
  private readonly onActivate: () => void;
  private triggerEl?: HTMLElement;
  private interactiveTarget?: HTMLElement;
  private listenerAttached = false;
  private keyboardEnhanced = false;
  private addedTabIndex = false;
  private addedRole = false;
  private addedAriaLabel = false;
  private addedAriaHasPopup = false;

  constructor(host: ReactiveControllerHost & HTMLElement, onActivate: () => void) {
    this.onActivate = onActivate;
    host.addController(this);
  }

  /** Currently bound interactive trigger element (or slotted trigger) for focus restoration. */
  get trigger(): HTMLElement | undefined {
    return this.interactiveTarget ?? this.triggerEl;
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
    if (this.addedAriaHasPopup && this.interactiveTarget) {
      this.interactiveTarget.removeAttribute("aria-haspopup");
      this.addedAriaHasPopup = false;
    }
    this.interactiveTarget = undefined;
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
      if (isInteractiveControl(el)) {
        this.interactiveTarget = el;
      } else {
        const innerInteractive = findInteractiveDescendant(el);
        if (innerInteractive) {
          // Wrapper contains an interactive control: keep wrapper non-interactive
          // to avoid nested interactive controls and duplicate Tab stops.
          this.interactiveTarget = innerInteractive;
        } else if (!isDisabledControl(el)) {
          this.keyboardEnhanced = true;
          this.interactiveTarget = el;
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
      }
      this.attachListeners(el);
      if (this.interactiveTarget && !this.interactiveTarget.hasAttribute("aria-haspopup")) {
        this.interactiveTarget.setAttribute("aria-haspopup", "dialog");
        this.addedAriaHasPopup = true;
      }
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

  private isEventFromDisabledControl(e: Event): boolean {
    if (isDisabledControl(this.triggerEl)) return true;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    for (const node of path) {
      if (node === this.triggerEl) break;
      if (node instanceof HTMLElement && isDisabledControl(node)) return true;
    }
    return false;
  }

  private readonly onTriggerClick = (e: MouseEvent): void => {
    if (!this.isEventFromDisabledControl(e)) {
      this.onActivate();
    }
  };

  private readonly onTriggerKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented || e.repeat) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    if (this.isEventFromDisabledControl(e)) return;
    e.preventDefault();
    this.onActivate();
  };
}
