import { css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { DocumentListenersController } from "../../internal/document-listeners.js";
import { composedContains, isFocusable } from "../../internal/floating.js";
import { ModalTriggerController } from "../../internal/modal-trigger.js";
import { registerOpenModal, unregisterOpenModal } from "../../internal/modal-registry.js";
import { prefersReducedMotion } from "../../internal/motion.js";
import { spacingRules, toCss } from "../../internal/style-gen.js";
import type { LustrousCloseReason, LustrousOpenChangeCompleteEvent } from "../../theme/events.js";
import "../../theme/events.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousShortcutScopeController } from "../../internal/shortcut-scope.js";
import { lustrousBase } from "../../theme/theme.js";
import type { LustrousPaddingValue } from "../lustrous-box/lustrous-box.js";
import { reconnectProseScopes } from "../../internal/prose-scope.js";

export type { LustrousOpenChangeCompleteEvent };

/** ARIA role applied to the inner native `<dialog>` element (named `dialogRole` to avoid shadowing `HTMLElement.role`). */
export type LustrousDialogRole = "dialog" | "alertdialog";

/**
 * Target focused when a modal closes.
 * Pass an element, a boolean (`false` suppresses restoration, `true` uses default),
 * `null` (default fallback), or a callback evaluated lazily when closing finishes
 * (returning `false` or `undefined` suppresses restoration).
 */
export type LustrousModalFinalFocus =
  | boolean
  | HTMLElement
  | null
  | (() => HTMLElement | boolean | null | void);

let scrollLocks = 0;

/** Tree-order search that descends into `<slot>` assignments so slotted content inside composed surfaces is found. */
function findFlat(nodes: Iterable<Element>, match: (el: Element) => boolean): HTMLElement | undefined {
  for (const n of nodes) {
    if (n instanceof HTMLSlotElement) {
      const r = findFlat(n.assignedElements({ flatten: true }), match);
      if (r) return r;
      continue;
    }
    if (match(n)) return n as HTMLElement;
    const r = findFlat(n.children, match);
    if (r) return r;
  }
  return undefined;
}

/**
 * `<lustrous-modal>` — Accessible modal primitive built on native `<dialog>.showModal()`.
 * Locks background scroll, renders in the top layer with a themed scrim, coordinates
 * layered Escape dismissal via `ShortcutManager`, plays enter/exit motion, and restores focus on close.
 *
 * @slot - Modal surface content.
 * @slot trigger - Optional trigger element that opens the modal on click.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "escape" | "scrim" }>` (cancelable).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` when `open` transitions.
 * @fires lustrous-open-change-complete - `CustomEvent<{ open: boolean }>` after the enter or exit transition settles.
 * @csspart dialog - The native `<dialog>`.
 * @csspart viewport - The centering viewport container (padding `m` by default, or `0` with `full-screen`).
 */
@customElement("lustrous-modal")
export class LustrousModal extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: contents;
      }
      dialog {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--lustrous-color-on-surface);
        overflow: hidden;
        outline: none;
      }
      dialog:not([open]),
      dialog[hidden] {
        display: none;
      }
      dialog::backdrop {
        background-color: var(--lustrous-color-scrim);
      }
      :host([scrim="immersive"]) dialog::backdrop {
        background-color: var(--lustrous-color-scrim-immersive);
      }
      :host([scrim-blur]) dialog::backdrop {
        backdrop-filter: blur(4px);
      }
      @media (prefers-reduced-transparency: reduce) {
        :host([scrim-blur]) dialog::backdrop {
          backdrop-filter: none;
        }
      }
      dialog[open] {
        display: block;
      }
      dialog[open]::backdrop {
        animation-name: lustrous-modal-fade-in;
        animation-duration: var(--lustrous-duration-short150);
        animation-timing-function: var(--lustrous-easing-linear);
        animation-fill-mode: backwards;
        transition-property: none;
      }
      dialog[data-ending-style]::backdrop {
        animation-name: lustrous-modal-fade-out;
        animation-duration: var(--lustrous-duration-short100);
        animation-timing-function: var(--lustrous-easing-linear);
        animation-fill-mode: forwards;
        transition-property: none;
      }
      .viewport {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        padding: var(--lustrous-space-m);
        pointer-events: none;
      }
      /* Declared before spacingRules("padding", ".viewport") so an explicit padding attribute overrides 0. */
      :host([full-screen]) .viewport {
        padding: 0;
      }
      dialog[open] .viewport {
        transform-origin: center;
        animation-name: lustrous-modal-scale-in;
        animation-duration: var(--lustrous-duration-short150);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: backwards;
      }
      dialog[data-ending-style] .viewport {
        transform-origin: center;
        animation-name: lustrous-modal-scale-out;
        animation-duration: var(--lustrous-duration-short100);
        animation-timing-function: var(--lustrous-easing-standard-neutral);
        animation-fill-mode: forwards;
      }
      :host([full-screen]) dialog[open] .viewport {
        animation-name: lustrous-modal-fade-in;
        animation-duration: var(--lustrous-duration-short150);
        animation-timing-function: var(--lustrous-easing-linear);
        animation-fill-mode: backwards;
      }
      :host([full-screen]) dialog[data-ending-style] .viewport {
        animation-name: lustrous-modal-fade-out;
        animation-duration: var(--lustrous-duration-short100);
        animation-timing-function: var(--lustrous-easing-linear);
        animation-fill-mode: forwards;
      }
      ::slotted(:not([slot])) {
        pointer-events: auto;
      }
      dialog[data-ending-style],
      dialog[data-ending-style] .viewport,
      dialog[data-ending-style] ::slotted(:not([slot])) {
        pointer-events: none;
      }
      @keyframes lustrous-modal-fade-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes lustrous-modal-fade-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @keyframes lustrous-modal-scale-in {
        from {
          opacity: 0;
          transform: scale(0.95);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      @keyframes lustrous-modal-scale-out {
        from {
          opacity: 1;
          transform: scale(1);
        }
        to {
          opacity: 0;
          transform: scale(0.95);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        dialog[open]::backdrop,
        dialog[data-ending-style]::backdrop,
        dialog[open] .viewport,
        dialog[data-ending-style] .viewport,
        :host([full-screen]) dialog[open] .viewport,
        :host([full-screen]) dialog[data-ending-style] .viewport {
          animation-name: none;
        }
      }
    `,
    toCss(spacingRules("padding", ".viewport")),
  ];

  @property({ type: Boolean, reflect: true }) open = false;
  /** Accessible name of the dialog. */
  @property() label = "";
  /** Viewport padding around the surface (spacing token). @default "m" */
  @property({ reflect: true }) padding?: LustrousPaddingValue;
  /** Edge-to-edge full-screen presentation: removes default viewport padding and switches motion to fade-only. */
  @property({ type: Boolean, reflect: true, attribute: "full-screen" }) fullScreen = false;
  /** ARIA role placed on the inner native `<dialog>` element (named `dialog-role` to avoid shadowing `HTMLElement.role`). @default "dialog" */
  @property({ reflect: true, attribute: "dialog-role" }) dialogRole: LustrousDialogRole = "dialog";
  /** `default` scrim, or `immersive` (near-opaque, for media). */
  @property({ reflect: true }) scrim: "default" | "immersive" = "default";
  /** Blur the page behind the scrim; automatically disabled under `prefers-reduced-transparency: reduce`. */
  @property({ type: Boolean, reflect: true, attribute: "scrim-blur" }) scrimBlur = false;
  /**
   * Keeps the modal's slotted light-DOM children mounted while hidden (`display: none`).
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: "keep-mounted" }) keepMounted = false;

  /**
   * Element (or resolver) focused when the modal closes.
   * Pass `false` (or a function returning `false` or `undefined`) to suppress focus restoration.
   * Default: the previously focused element, else the `trigger` slot's element.
   * Property only.
   */
  @property({ attribute: false }) returnFocus?: LustrousModalFinalFocus;

  /** Alias for `returnFocus`. Property only. */
  @property({ attribute: false })
  get finalFocus(): LustrousModalFinalFocus | undefined {
    return this.returnFocus;
  }
  set finalFocus(value: LustrousModalFinalFocus | undefined) {
    const old = this.returnFocus;
    this.returnFocus = value;
    this.requestUpdate("finalFocus", old);
  }

  /**
   * Element (or resolver) focused when the modal opens. Takes priority over
   * `[autofocus]` and the first focusable element. Property only.
   */
  @property({ attribute: false }) initialFocus?: HTMLElement | (() => HTMLElement | null | undefined) | null;

  /**
   * @internal Fallback focus target supplied by wrapper components (`<lustrous-dialog modal>`)
   * whose `<slot name="trigger">` is hosted outside `<lustrous-modal>`.
   */
  @property({ attribute: false }) fallbackReturnFocus?: HTMLElement;

  @query("dialog") protected dialog!: HTMLDialogElement;
  /** True while the modal is running its exit transition prior to calling `dialog.close()`. */
  protected exiting = false;
  @state() private surfaceMounted = false;
  /**
   * Reactive lifecycle flag for subclasses (`LustrousBottomSheet`, `LustrousLightboxBase`)
   * that defer heavy shadow subtrees while closed. Stays `true` while `open`, during exit
   * transitions, or when `keepMounted` is `true`, and resets after closing completes.
   */
  protected get isSurfaceMounted(): boolean {
    return this.open || this.surfaceMounted || this.keepMounted;
  }
  /** Whether opening this modal pushes an active `ShortcutScope` (false on `<lustrous-sidebar-drawer>`). */
  protected static managesShortcutScope = true;
  protected readonly shortcutScope = new LustrousShortcutScopeController(this, {
    active: false,
    ignoreScopeRegistrations: !(this.constructor as typeof LustrousModal).managesShortcutScope,
  });
  protected readonly triggerController = new ModalTriggerController(this, () => {
    this.open = true;
  });
  private readonly documentListeners = new DocumentListenersController(this, {
    active: false,
    listeners: [
      { type: "keydown", listener: (e) => this.onDocumentKeydownCapture(e), options: true },
      { type: "keyup", listener: (e) => this.onDocumentKeyupCapture(e), options: true },
      { type: "keydown", listener: (e) => this.onDocumentEscapeKeydown(e) },
    ],
    onDeactivate: () => this.clearLastEscapeEvent(),
  });
  private returnTo: HTMLElement | null = null;
  private pointerDownOnScrim = false;
  private locked = false;
  private transitionGen = 0;
  private transitionTimer?: ReturnType<typeof setTimeout>;
  private expectedNativeCloses = 0;
  private lastEscapeEvent: KeyboardEvent | null = null;
  private clearEscapeTimer?: ReturnType<typeof setTimeout>;
  private lastInnerFocus?: HTMLElement;

  /** Opens the modal. */
  show(): void {
    this.open = true;
  }
  /** Closes the modal. */
  hide(): void {
    this.open = false;
  }

  /** Enter transition duration in ms (`0` under `prefers-reduced-motion`). Subclasses may override. */
  protected getEnterDurationMs(): number {
    return prefersReducedMotion() ? 0 : 150;
  }

  /** Exit transition duration in ms (`0` under `prefers-reduced-motion`). Subclasses may override. */
  protected getExitDurationMs(): number {
    return prefersReducedMotion() ? 0 : 100;
  }

  /** Hook called after closing completes (after `dialog.close()`, scroll unlock, and focus restore). */
  protected onCloseComplete(): void {}

  private clearTransitionTimer(): void {
    if (this.transitionTimer !== undefined) {
      clearTimeout(this.transitionTimer);
      this.transitionTimer = undefined;
    }
  }

  private dispatchOpenChangeComplete(open: boolean): void {
    this.dispatchEvent(
      new CustomEvent("lustrous-open-change-complete", { detail: { open }, bubbles: false, composed: false }),
    );
  }

  private suppressWhileExiting = (e: Event): void => {
    if (!this.exiting) return;
    if (e.type === "keydown" && (e as KeyboardEvent).key === "Escape") return;
    e.preventDefault();
    e.stopPropagation();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("focusin", this.onInnerFocusIn);
    this.addEventListener("click", this.suppressWhileExiting, true);
    this.addEventListener("submit", this.suppressWhileExiting, true);
    this.addEventListener("keydown", this.suppressWhileExiting, true);
    this.documentListeners.setActive(this.open);
    this.shortcutScope.setActive((this.constructor as typeof LustrousModal).managesShortcutScope && this.open);
    if (this.open && this.dialog && !this.dialog.open) {
      this.requestUpdate("open", undefined);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("focusin", this.onInnerFocusIn);
    this.removeEventListener("click", this.suppressWhileExiting, true);
    this.removeEventListener("submit", this.suppressWhileExiting, true);
    this.removeEventListener("keydown", this.suppressWhileExiting, true);
    this.clearLastEscapeEvent();
    this.clearTransitionTimer();
    this.transitionGen += 1;
    this.exiting = false;
    this.surfaceMounted = false;
    this.expectedNativeCloses = 0;
    this.pointerDownOnScrim = false;
    this.dialog?.removeAttribute("data-ending-style");
    if (this.dialog?.open) {
      this.dialog.removeAttribute("open");
    }
    this.unlockScroll();
    unregisterOpenModal(this);
  }

  private onInnerFocusIn = (e: FocusEvent): void => {
    const t = e.composedPath()[0];
    if (t instanceof HTMLElement && t !== this.dialog) this.lastInnerFocus = t;
  };

  protected static deepActive(): HTMLElement | null {
    let a: Element | null = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return a instanceof HTMLElement ? a : null;
  }

  private lockScroll(): void {
    if (this.locked) return;
    this.locked = true;
    if (scrollLocks++ === 0) document.documentElement.style.setProperty("overflow", "hidden");
  }

  private unlockScroll(): void {
    if (!this.locked) return;
    this.locked = false;
    if (--scrollLocks === 0) document.documentElement.style.removeProperty("overflow");
  }

  private restoreFocus(focusWasInside: boolean): void {
    const activeAfter = LustrousModal.deepActive();
    const lost = focusWasInside || !activeAfter || activeAfter === document.body || composedContains(this, activeAfter);
    const usable = (el: unknown): el is HTMLElement =>
      el instanceof HTMLElement && el.isConnected && el !== document.body;
    const spec = this.returnFocus;
    const prev = this.returnTo;
    this.returnTo = null;
    if (!lost) return;
    const triggerEl = this.triggerController.trigger ?? this.fallbackReturnFocus;
    const restoredByBrowser =
      activeAfter &&
      activeAfter !== document.body &&
      (activeAfter === prev || (triggerEl !== undefined && composedContains(triggerEl, activeAfter)))
        ? activeAfter
        : null;
    if (typeof spec === "function") {
      // Native dialog.close() restores focus to the element active before showModal(); clear it
      // beforehand so a callback that calls opener.focus() and returns undefined keeps focus there.
      if (restoredByBrowser) restoredByBrowser.blur();
      const raw = spec();
      if (raw === false || raw === undefined) return;
      const target = usable(raw) ? raw : [prev, triggerEl].find(usable);
      if (target && LustrousModal.deepActive() !== target) target.focus({ preventScroll: true });
      return;
    }
    if (spec === false) {
      if (restoredByBrowser && LustrousModal.deepActive() === restoredByBrowser) {
        restoredByBrowser.blur();
      }
      return;
    }
    const target = usable(spec) ? spec : [prev, triggerEl].find(usable);
    if (target && LustrousModal.deepActive() !== target) target.focus({ preventScroll: true });
  }

  private finishClose(gen: number, emitComplete: boolean): void {
    if (gen !== this.transitionGen) return;
    const d = this.dialog;
    const activeBefore = LustrousModal.deepActive();
    const triggerEl = this.triggerController.trigger ?? this.fallbackReturnFocus;
    const returnedToOpener =
      !d?.open &&
      activeBefore !== null &&
      (activeBefore === this.returnTo || (triggerEl !== undefined && composedContains(triggerEl, activeBefore)));
    const focusWasInside =
      !activeBefore || activeBefore === document.body || composedContains(this, activeBefore) || returnedToOpener;
    this.exiting = false;
    if (!this.open) {
      this.surfaceMounted = false;
    }
    unregisterOpenModal(this);
    d?.removeAttribute("data-ending-style");
    if (d?.open) {
      this.expectedNativeCloses += 1;
      d.close();
    }
    this.unlockScroll();
    try {
      this.restoreFocus(focusWasInside);
    } finally {
      this.onCloseComplete();
      if (emitComplete && this.isConnected) {
        this.dispatchOpenChangeComplete(false);
      }
    }
  }

  /** Asks to close; closes unless a listener cancels. */
  protected requestClose(reason: LustrousCloseReason): void {
    if (!this.open || this.exiting) return;
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) this.open = false;
  }

  private clearLastEscapeEvent(): void {
    if (this.clearEscapeTimer !== undefined) {
      clearTimeout(this.clearEscapeTimer);
      this.clearEscapeTimer = undefined;
    }
    this.lastEscapeEvent = null;
  }

  private onDocumentKeydownCapture = (e: KeyboardEvent): void => {
    if (e.key === "Escape") {
      this.clearLastEscapeEvent();
      this.lastEscapeEvent = e;
    } else if (this.lastEscapeEvent) {
      this.clearLastEscapeEvent();
    }
  };

  private onDocumentKeyupCapture = (e: KeyboardEvent): void => {
    if (e.key === "Escape" && this.lastEscapeEvent) {
      if (this.clearEscapeTimer !== undefined) clearTimeout(this.clearEscapeTimer);
      this.clearEscapeTimer = setTimeout(() => {
        this.clearEscapeTimer = undefined;
        this.lastEscapeEvent = null;
      }, 0);
    }
  };

  /** True when the active Escape `keydown` event was already consumed (`preventDefault()`) by a nested handler. */
  protected isEscapeDefaultPrevented(): boolean {
    return Boolean(this.lastEscapeEvent?.defaultPrevented);
  }

  private onDocumentEscapeKeydown = (e: KeyboardEvent): void => {
    if (!this.open || this.exiting || e.key !== "Escape" || e.defaultPrevented) return;
    if (!this.shortcutScope.canHandleEscape(e)) return;
    if (!e.isTrusted) {
      e.preventDefault();
      this.requestClose("escape");
    }
  };

  protected onCancel(e: Event): void {
    e.preventDefault();
    const consumed = this.isEscapeDefaultPrevented();
    this.clearLastEscapeEvent();
    if (!this.open || this.exiting || consumed || !this.shortcutScope.canHandleEscape(e)) return;
    this.requestClose("escape");
  }

  /**
   * Handles native `<dialog>` close events when the browser skips `cancel`
   * (for example, Escape closing a programmatically opened dialog without prior user activation).
   */
  protected onNativeClose(): void {
    if (this.expectedNativeCloses > 0) {
      this.expectedNativeCloses -= 1;
      return;
    }
    if (this.dialog?.open) return;
    if (this.exiting) {
      if (!this.dialog.open) {
        this.clearTransitionTimer();
        const gen = ++this.transitionGen;
        this.finishClose(gen, true);
      }
      return;
    }
    if (!this.open || !this.isConnected) return;
    const prev = this.lastInnerFocus;
    const reopen = () => {
      this.dialog.showModal();
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    };
    const consumed = this.isEscapeDefaultPrevented();
    this.clearLastEscapeEvent();
    if (consumed || !this.shortcutScope.canHandleEscape()) {
      reopen();
      return;
    }
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason: "escape" },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) this.open = false;
    else reopen();
  }

  protected onPointerDown(e: PointerEvent): void {
    if (this.exiting) return;
    this.pointerDownOnScrim = e.target === this.dialog || (e.target as Element).classList?.contains("viewport");
  }

  protected onClick(e: MouseEvent): void {
    const onScrim = e.target === this.dialog || (e.target as Element).classList?.contains("viewport");
    if (onScrim && this.pointerDownOnScrim) this.requestClose("scrim");
    this.pointerDownOnScrim = false;
  }

  protected onTriggerSlotChange(e: Event): void {
    this.triggerController.handleSlotChange(e);
  }

  protected onDefaultSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    reconnectProseScopes(slot.assignedElements({ flatten: true }));
  };

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("open")) {
      if (this.open) {
        this.surfaceMounted = true;
      } else if (changed.get("open") === true && (this.dialog?.open || this.exiting)) {
        this.surfaceMounted = true;
      } else if (!this.exiting) {
        this.surfaceMounted = false;
      }
      this.documentListeners.setActive(this.open);
      this.shortcutScope.setActive((this.constructor as typeof LustrousModal).managesShortcutScope && this.open);
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has("open")) return;
    const d = this.dialog;
    let syncComplete: boolean | undefined;
    let enterGen: number | undefined;
    let closeError: unknown;
    let hasCloseError = false;
    if (this.open && (!d.open || this.exiting)) {
      const wasExiting = this.exiting;
      this.clearTransitionTimer();
      const gen = ++this.transitionGen;
      this.exiting = false;
      this.pointerDownOnScrim = false;
      d.removeAttribute("data-ending-style");
      if (!wasExiting && !d.open) {
        this.returnTo = LustrousModal.deepActive();
      }
      if (!d.open) {
        d.showModal();
      }
      registerOpenModal(this);
      this.lockScroll();
      const slot = this.renderRoot.querySelector<HTMLSlotElement>("slot:not([name])");
      const nodes = slot?.assignedElements({ flatten: true }) ?? [];
      const auto = findFlat(nodes, (n) => n.hasAttribute("autofocus"));
      const resolvedInitial = typeof this.initialFocus === "function" ? this.initialFocus() : this.initialFocus;
      const explicit = resolvedInitial?.isConnected ? resolvedInitial : undefined;
      const target = explicit ?? auto ?? findFlat(nodes, (n) => !n.hasAttribute("disabled") && isFocusable(n));
      if (target) target.focus({ preventScroll: true });
      else d.focus({ preventScroll: true });
      enterGen = gen;
    } else if (!this.open && (d.open || this.exiting || this.locked)) {
      unregisterOpenModal(this);
      if (!this.exiting) {
        this.clearTransitionTimer();
        const gen = ++this.transitionGen;
        this.pointerDownOnScrim = false;
        const exitMs = d.open ? this.getExitDurationMs() : 0;
        if (exitMs <= 0) {
          syncComplete = false;
          try {
            this.finishClose(gen, false);
          } catch (err) {
            closeError = err;
            hasCloseError = true;
          }
        } else {
          this.exiting = true;
          d.setAttribute("data-ending-style", "");
          this.transitionTimer = setTimeout(() => {
            this.transitionTimer = undefined;
            this.finishClose(gen, true);
          }, exitMs);
        }
      }
    }
    if (changed.get("open") !== undefined) {
      this.dispatchEvent(new CustomEvent("lustrous-toggle", { detail: { open: this.open }, bubbles: false, composed: false }));
    }
    if (enterGen !== undefined) {
      const gen = enterGen;
      const enterMs = this.getEnterDurationMs();
      if (enterMs <= 0) {
        if (gen === this.transitionGen && this.open && this.isConnected) {
          this.dispatchOpenChangeComplete(true);
        }
      } else {
        this.transitionTimer = setTimeout(() => {
          this.transitionTimer = undefined;
          if (gen === this.transitionGen && this.open && this.isConnected) {
            this.dispatchOpenChangeComplete(true);
          }
        }, enterMs);
      }
    } else if (syncComplete === false && this.isConnected) {
      this.dispatchOpenChangeComplete(false);
    }
    if (hasCloseError) throw closeError;
  }

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "aria-label", "aria-description"];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === "aria-label" || name === "aria-description") this.requestUpdate();
  }

  /** Accessible description forwarded to the inner `<dialog>` element. */
  @property({ attribute: "aria-description", reflect: true })
  override ariaDescription: string | null = null;

  protected override render() {
    return html`<slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
      <dialog
        part="dialog"
        role=${this.dialogRole}
        tabindex="-1"
        aria-modal=${this.open ? "true" : nothing}
        data-lustrous-shortcut-scope=""
        data-lustrous-prose-direction-reset=""
        aria-label=${this.label || this.getAttribute("aria-label") || nothing}
        aria-description=${this.ariaDescription || nothing}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
        @pointerdown=${this.onPointerDown}
        @click=${this.onClick}
      >
        <div part="viewport" class="viewport"><slot @slotchange=${this.onDefaultSlotChange}></slot></div>
      </dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-modal": LustrousModal;
  }
}
