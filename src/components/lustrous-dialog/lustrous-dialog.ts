import { css, html, isServer, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { ModalTriggerController } from "../../internal/modal-trigger.js";
import { LustrousScrollFocusController, scrollFocusRingCss } from "../../internal/scroll-focus.js";
import { toCss } from "../../internal/style-gen.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousMediaController } from "../../theme/media.js";
import { lustrousBase, lustrousType } from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import "../lustrous-bottom-sheet/lustrous-bottom-sheet.js";
import "../lustrous-button/lustrous-button.js";
import { close } from "../../icons/close.js";
import { registerCoreLustrousIcons } from "../../icons/runtime.js";
import "../lustrous-icon-button/lustrous-icon-button.js";

registerCoreLustrousIcons({ close });
import type { LustrousDialogRole, LustrousModalFinalFocus } from "../lustrous-modal/lustrous-modal.js";
import "../lustrous-modal/lustrous-modal.js";
import { reconnectProseScopes } from "../../internal/prose-scope.js";

export type LustrousDialogSize = "s" | "m" | "l";

/**
 * `<lustrous-dialog>` — Structured inline or `modal` dialog card built on `<lustrous-modal>`.
 *
 * - Sizes: `s` (320px), `m` (420px, default), `l` (560px).
 * - Supports optional `heading` / `slot="heading"` (with automatic BiDi isolation), optional
 *   `slot="header-banner"` lockup above the title row, optional header close button
 *   (`dismissible` / `close-label` / `close-disabled`), scrolling body (`<slot>`), built-in
 *   `primary-action` / `secondary-action` buttons, or custom `<slot name="actions">`.
 * - In `modal` mode, wraps the card in `<lustrous-modal>` (or `<lustrous-bottom-sheet>` when
 *   `mobile-drawer` matches `<= 768px`).
 *
 * @slot - Dialog body content.
 * @slot header-banner - Optional visual lockup or banner rendered above the `<h2>` title row so image `alt` text stays outside `<h2>`'s accessible name.
 * @slot heading - Optional rich or prose heading content isolated inside `<lustrous-prose-direction-scope>`.
 * @slot actions - Custom action buttons replacing built-in action buttons.
 * @slot trigger - Trigger element that opens the dialog on click (when `modal` is set).
 * @fires lustrous-action - `CustomEvent<{ action: "primary" | "secondary" }>` (cancelable).
 * @fires lustrous-close-request - `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>` (cancelable).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` when `modal` opens or closes.
 * @fires lustrous-open-change-complete - `CustomEvent<{ open: boolean }>` after modal enter or exit transitions settle.
 * @csspart card - The dialog card surface.
 * @csspart scroller - The inner scroll wrapper around heading, body, and actions.
 * @csspart header-banner - The optional banner container rendered above the title row.
 * @csspart heading - The `<h2>` heading element.
 * @csspart close-button - The optional header close button (`dismissible`).
 * @csspart body - The scrolling body container.
 * @csspart actions - The action row container.
 * @csspart drawer - The mobile bottom-sheet drawer content wrapper (`mobile-drawer`).
 */
@customElement("lustrous-dialog")
export class LustrousDialog extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: block;
      }
      :host([modal]) {
        display: contents;
      }
      .card {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        width: 420px;
        max-width: calc(100vw - 32px);
        max-height: calc(100dvh - 64px);
        overflow: hidden;
        border: 1px solid var(--lustrous-color-outline-variant);
        border-radius: var(--lustrous-radius-2xl);
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        box-shadow: var(--lustrous-elevation-level2);
        outline: none;
      }
      :host([size="s"]) .card {
        width: 320px;
      }
      :host([size="l"]) .card {
        width: 560px;
      }
      .scroller {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
      }
      .scroller,
      .body {
        scrollbar-width: thin;
        scrollbar-color: var(--lustrous-color-surface-container-highest) transparent;
      }
      .header-stack {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: var(--lustrous-space-m);
        flex-shrink: 0;
        width: 100%;
        padding: var(--lustrous-space-2xl) var(--lustrous-space-2xl) var(--lustrous-space-m);
      }
      .header-banner {
        display: block;
        width: 100%;
      }
      .heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--lustrous-space-m);
        flex-shrink: 0;
        padding: var(--lustrous-space-2xl) var(--lustrous-space-2xl) var(--lustrous-space-m);
      }
      .header-stack .heading {
        padding: 0;
        width: 100%;
      }
      .heading.close-only {
        justify-content: flex-end;
      }
      .heading-scope {
        display: block;
        flex-grow: 1;
        min-width: 0;
      }
      h2 {
        margin: 0;
        flex-grow: 1;
        min-width: 0;
        outline: none;
        ${lustrousType("headline-small")}
      }
      slot[hidden] {
        display: none;
      }
      .drawer-content {
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-l);
      }
      .drawer-content .header-stack,
      .drawer-content .heading {
        padding: 0;
      }
      .drawer-content .body {
        overflow: visible;
        padding: 0;
      }
      .drawer-content .actions {
        padding: 0;
      }
      .body {
        min-height: 0;
        overflow-y: auto;
        padding: 0 var(--lustrous-space-2xl);
        ${lustrousType("body-medium")}
      }
      .card.no-header .body {
        padding-top: var(--lustrous-space-2xl);
      }
      .no-actions .body {
        padding-bottom: var(--lustrous-space-2xl);
      }
      @media (max-height: 400px) {
        .body {
          flex-shrink: 0;
        }
      }
      .actions {
        display: flex;
        flex-shrink: 0;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: var(--lustrous-space-s);
        padding: var(--lustrous-space-l) var(--lustrous-space-2xl) var(--lustrous-space-2xl);
      }
      .actions[hidden] {
        display: none;
      }
      :host([actions-layout="stacked"]) .actions {
        flex-direction: column-reverse;
        align-items: stretch;
      }
      :host([actions-layout="split"]) .actions {
        justify-content: space-between;
      }
      @media (forced-colors: active) {
        .card {
          border: 1px solid CanvasText;
        }
        .scroller,
        .body {
          scrollbar-color: auto;
        }
      }
    `,
    toCss(scrollFocusRingCss(".scroller", ".body")),
  ];

  /** Optional dialog heading (also used as the accessible name when set). */
  @property() heading = "";
  /** Optional fallback accessible label when `heading` is omitted. */
  @property() label = "";
  @property({ reflect: true }) size: LustrousDialogSize = "m";
  @property({ attribute: "primary-action" }) primaryAction = "";
  @property({ attribute: "secondary-action" }) secondaryAction = "";
  /** Button `type` forwarded to the primary action (`"button"`, `"submit"`, or `"reset"`). @default "button" */
  @property({ attribute: "primary-action-type" }) primaryActionType: "button" | "submit" | "reset" = "button";
  /** Button `type` forwarded to the secondary action (`"button"`, `"submit"`, or `"reset"`). @default "button" */
  @property({ attribute: "secondary-action-type" }) secondaryActionType: "button" | "submit" | "reset" = "button";
  /** External `<form id="...">` associated with the primary action button. */
  @property({ attribute: "primary-action-form" }) primaryActionForm?: string;
  /** External `<form id="...">` associated with the secondary action button. */
  @property({ attribute: "secondary-action-form" }) secondaryActionForm?: string;
  /** Layout alignment for the actions footer (`"end"`, `"stacked"`, or `"split"`). @default "end" */
  @property({ reflect: true, attribute: "actions-layout" }) actionsLayout: "end" | "stacked" | "split" = "end";
  /** Accessible description forwarded to the inner `<dialog>` or inline dialog card. */
  @property({ attribute: "aria-description", reflect: true })
  override ariaDescription: string | null = null;
  @property({ type: Boolean, attribute: "primary-disabled" }) primaryDisabled = false;
  @property({ type: Boolean, attribute: "secondary-disabled" }) secondaryDisabled = false;
  /** Marks the primary action button `aria-disabled="true"` (visually disabled while staying focusable and emitting observable click events). */
  @property({ type: Boolean, attribute: "primary-aria-disabled" }) primaryAriaDisabled = false;
  /** Marks the secondary action button `aria-disabled="true"` (visually disabled while staying focusable and emitting observable click events). */
  @property({ type: Boolean, attribute: "secondary-aria-disabled" }) secondaryAriaDisabled = false;
  @property({ type: Boolean, reflect: true }) dismissible = false;
  @property({ attribute: "close-label" }) closeLabel = "";
  @property({ type: Boolean, attribute: "close-disabled" }) closeDisabled = false;
  @property({ attribute: false }) onClose?: (e: MouseEvent) => void;
  /** ARIA role placed on the inner `<dialog>` (modal) or inline card (named `dialog-role` to avoid shadowing `HTMLElement.role`). @default "dialog" */
  @property({ reflect: true, attribute: "dialog-role" }) dialogRole: LustrousDialogRole = "dialog";
  @property({ type: Boolean, reflect: true }) modal = false;
  /** Renders modal dialogs inside a `<lustrous-bottom-sheet default-snap-point="1">` at `<= 768px`. */
  @property({ type: Boolean, reflect: true, attribute: "mobile-drawer" }) mobileDrawer = false;
  /** Blurs the modal backdrop scrim (`backdrop-filter: blur`); automatically disabled under `prefers-reduced-transparency: reduce`. */
  @property({ type: Boolean, reflect: true, attribute: "scrim-blur" }) scrimBlur = false;
  /** Makes the `<h2>` heading focusable (`tabindex="-1"`) and focuses it on open when `initialFocus` is unset. */
  @property({ type: Boolean, reflect: true, attribute: "focus-heading" }) focusHeading = false;
  /** With `modal`: element, boolean, or resolver focused on close (forwarded to the inner modal/bottom-sheet; property only). */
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
  @property({ attribute: false }) initialFocus?: HTMLElement | (() => HTMLElement | null | undefined) | null;
  @property({ type: Boolean, reflect: true }) open = false;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "aria-label"];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === "aria-label" && old !== value) this.requestUpdate();
  }

  @query("h2") private headingEl?: HTMLHeadingElement;
  @query(".scroller") private scrollerEl?: HTMLDivElement;
  @query(".body") private bodyEl?: HTMLDivElement;
  private readonly mobile = new LustrousMediaController(this, breakpoints.mobile);
  private readonly scrollFocus = new LustrousScrollFocusController(this, {
    active: () => !this.modal || this.open,
    targets: {
      scroller: () => this.scrollerEl,
      body: () => this.bodyEl,
    },
  });
  private readonly triggerController = new ModalTriggerController(this, () => {
    this.open = true;
  });
  private readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);
  @state() private keepingMounted = false;
  @state() private hasCustomActions = false;
  @state() private hasHeaderBanner = false;
  @state() private hasHeadingSlot = false;
  @state() private slottedHeadingText = "";

  /**
   * @internal Fallback focus target forwarded from wrapper components (`<lustrous-keyboard-shortcuts-modal>`).
   */
  @property({ attribute: false }) fallbackReturnFocus?: HTMLElement;

  /** The rendered `<h2>` heading element (useful for programmatic focus management). */
  get headingElement(): HTMLHeadingElement | null {
    return this.headingEl ?? null;
  }

  private syncHeaderBannerSlot(slot?: HTMLSlotElement | null): void {
    if (slot) {
      const assigned = slot.assignedElements({ flatten: true });
      this.hasHeaderBanner = assigned.length > 0;
      reconnectProseScopes(assigned);
    } else if (typeof this.querySelectorAll === "function") {
      this.hasHeaderBanner = this.querySelectorAll(':scope > [slot="header-banner"]').length > 0;
    } else {
      this.hasHeaderBanner = false;
    }
  }

  private syncHeadingSlot(slot?: HTMLSlotElement | null): void {
    if (slot) {
      const assigned = slot.assignedElements({ flatten: true });
      this.hasHeadingSlot = assigned.length > 0;
      this.slottedHeadingText = assigned
        .map((n) => n.textContent?.trim() ?? "")
        .filter(Boolean)
        .join(" ");
      reconnectProseScopes(assigned);
    } else if (typeof this.querySelectorAll === "function") {
      const slotted = [...this.querySelectorAll(':scope > [slot="heading"]')];
      this.hasHeadingSlot = slotted.length > 0;
      this.slottedHeadingText = slotted
        .map((n) => n.textContent?.trim() ?? "")
        .filter(Boolean)
        .join(" ");
    } else {
      this.hasHeadingSlot = false;
      this.slottedHeadingText = "";
    }
  }

  private onHeaderBannerSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    this.syncHeaderBannerSlot(slot);
    this.scrollFocus.scheduleMeasure();
  };

  private onHeadingSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    this.syncHeadingSlot(slot);
    this.scrollFocus.scheduleMeasure();
  };

  private onDefaultSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    reconnectProseScopes(slot.assignedElements({ flatten: true }));
    this.scrollFocus.scheduleMeasure();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.hasCustomActions = typeof this.querySelector === "function" && !!this.querySelector(":scope > [slot=actions]");
    if (this.hasUpdated) {
      this.syncHeaderBannerSlot(this.renderRoot.querySelector<HTMLSlotElement>('slot[name="header-banner"]'));
      this.syncHeadingSlot(this.renderRoot.querySelector<HTMLSlotElement>('slot[name="heading"]'));
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.keepingMounted = false;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("modal") && !this.modal) {
      this.keepingMounted = false;
    }
    if (this.modal && changed.has("open")) {
      if (this.open) {
        this.keepingMounted = true;
        if (typeof this.querySelector === "function") {
          this.hasCustomActions = !!this.querySelector(":scope > [slot=actions]");
        }
        this.syncHeaderBannerSlot();
        this.syncHeadingSlot();
      } else if (changed.get("open") === true) {
        this.keepingMounted = true;
      }
    }
    if (!isServer && !this.hasUpdated && !this.arrivedWithShadowRoot && this.isConnected) {
      this.syncHeaderBannerSlot();
      this.syncHeadingSlot();
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (this.isConnected && !this.arrivedWithShadowRoot) {
      this.syncHeaderBannerSlot(this.renderRoot.querySelector<HTMLSlotElement>('slot[name="header-banner"]'));
      this.syncHeadingSlot(this.renderRoot.querySelector<HTMLSlotElement>('slot[name="heading"]'));
      const bodySlot = this.renderRoot.querySelector<HTMLSlotElement>("slot:not([name])");
      if (bodySlot) reconnectProseScopes(bodySlot.assignedElements({ flatten: true }));
    }
  }

  show(): void {
    this.open = true;
  }

  hide(): void {
    this.open = false;
  }

  private onAction(action: "primary" | "secondary"): void {
    const ariaDisabled = action === "primary" ? this.primaryAriaDisabled : this.secondaryAriaDisabled;
    const ev = new CustomEvent("lustrous-action", {
      detail: { action },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev) && this.modal && !ariaDisabled) this.open = false;
  }

  private onCloseClick(e: MouseEvent): void {
    this.onClose?.(e);
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason: "dismiss" },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev) && this.modal) this.open = false;
  }

  private onModalCloseRequest(e: CustomEvent<{ reason: string }>): void {
    if (e.target !== e.currentTarget) return;
    const ev = new CustomEvent("lustrous-close-request", {
      detail: e.detail,
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (!this.dispatchEvent(ev)) e.preventDefault();
  }

  private onModalToggle(e: CustomEvent<{ open: boolean }>): void {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (this.open !== e.detail.open) this.open = e.detail.open;
  }

  private onModalOpenChangeComplete(e: CustomEvent<{ open: boolean }>): void {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (!e.detail.open && !this.open) {
      this.keepingMounted = false;
    }
    this.dispatchEvent(
      new CustomEvent("lustrous-open-change-complete", {
        detail: { open: e.detail.open },
        bubbles: false,
        composed: false,
      }),
    );
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has("open") && this.open) {
      this.scrollFocus.scheduleMeasure();
    }
    if (this.modal && changed.has("open") && changed.get("open") !== undefined) {
      this.dispatchEvent(
        new CustomEvent("lustrous-toggle", { detail: { open: this.open }, bubbles: false, composed: false }),
      );
    }
  }

  private renderHeadingRow(hasTitle: boolean, showClose: boolean, headingFocusable: boolean): TemplateResult {
    return html`<div class="heading ${showClose && !hasTitle ? "close-only" : ""}">
      ${hasTitle
        ? html`<lustrous-prose-direction-scope class="heading-scope"
            ><h2
              part="heading"
              id="heading"
              tabindex=${headingFocusable ? "-1" : nothing}
              ?autofocus=${this.focusHeading && !this.initialFocus}
            >${this.heading}<slot name="heading" @slotchange=${this.onHeadingSlotChange}></slot></h2></lustrous-prose-direction-scope>`
        : html`<slot name="heading" hidden @slotchange=${this.onHeadingSlotChange}></slot>`}
      ${showClose
        ? html`<lustrous-icon-button
            part="close-button"
            icon="close"
            size="s"
            variant="on-surface"
            ?disabled=${this.closeDisabled}
            aria-label=${this.closeLabel || getLustrousLabels().close}
            @click=${this.onCloseClick}
          ></lustrous-icon-button>`
        : nothing}
    </div>`;
  }

  private renderDialogInner(): TemplateResult {
    const builtIn = this.primaryAction || this.secondaryAction;
    const hasActions = Boolean(builtIn) || this.hasCustomActions;
    const hasBanner = this.hasHeaderBanner;
    const hasTitle = Boolean(this.heading || this.hasHeadingSlot);
    const showClose = this.dismissible || Boolean(this.onClose);
    const hasTitleRow = hasTitle || showClose;
    const headingFocusable =
      this.focusHeading || Boolean(this.initialFocus && this.headingEl && this.initialFocus === this.headingEl);
    return html`${hasBanner
        ? html`<div class="header-stack">
            <div part="header-banner" class="header-banner">
              <slot name="header-banner" @slotchange=${this.onHeaderBannerSlotChange}></slot>
            </div>
            ${hasTitleRow
              ? this.renderHeadingRow(hasTitle, showClose, headingFocusable)
              : html`<slot name="heading" hidden @slotchange=${this.onHeadingSlotChange}></slot>`}
          </div>`
        : html`<slot name="header-banner" hidden @slotchange=${this.onHeaderBannerSlotChange}></slot>${hasTitleRow
            ? this.renderHeadingRow(hasTitle, showClose, headingFocusable)
            : html`<slot name="heading" hidden @slotchange=${this.onHeadingSlotChange}></slot>`}`}
      <div part="body" class="body" tabindex=${this.scrollFocus.tabIndex("body")}><slot @slotchange=${this.onDefaultSlotChange}></slot></div>
      <div part="actions" class="actions" ?hidden=${!hasActions}>
        <slot
          name="actions"
          @slotchange=${(e: Event) => {
            this.hasCustomActions = ((e.currentTarget as HTMLSlotElement | null)?.assignedElements().length ?? 0) > 0;
            this.scrollFocus.scheduleMeasure();
          }}
        >
          ${this.secondaryAction
            ? html`<lustrous-button
                variant="on-surface"
                type=${this.secondaryActionType}
                form=${this.secondaryActionForm ?? nothing}
                ?disabled=${this.secondaryDisabled}
                aria-disabled=${this.secondaryAriaDisabled ? "true" : nothing}
                @click=${() => this.onAction("secondary")}
                >${this.secondaryAction}</lustrous-button
              >`
            : nothing}
          ${this.primaryAction
            ? html`<lustrous-button
                variant="accent"
                type=${this.primaryActionType}
                form=${this.primaryActionForm ?? nothing}
                ?disabled=${this.primaryDisabled}
                aria-disabled=${this.primaryAriaDisabled ? "true" : nothing}
                @click=${() => this.onAction("primary")}
                >${this.primaryAction}</lustrous-button
              >`
            : nothing}
        </slot>
      </div>`;
  }

  private renderCard(): TemplateResult {
    const hasActions = Boolean(this.primaryAction || this.secondaryAction || this.hasCustomActions);
    const hasTitle = Boolean(this.heading || this.hasHeadingSlot);
    const hasHeader = this.hasHeaderBanner || hasTitle || this.dismissible || Boolean(this.onClose);
    const fallbackLabel = this.label || this.getAttribute("aria-label") || "";
    return html`<div
      part="card"
      class="card ${hasActions ? "" : "no-actions"} ${hasHeader ? "" : "no-header"}"
      data-lustrous-prose-direction-reset=""
      role=${this.modal ? nothing : this.dialogRole}
      aria-labelledby=${this.modal || !hasTitle ? nothing : "heading"}
      aria-label=${this.modal || hasTitle || !fallbackLabel ? nothing : fallbackLabel}
      aria-description=${this.modal || !this.ariaDescription ? nothing : this.ariaDescription}
    >
      <div part="scroller" class="scroller" tabindex=${this.scrollFocus.tabIndex("scroller")}>${this.renderDialogInner()}</div>
    </div>`;
  }

  protected override render() {
    if (!this.modal) return this.renderCard();
    const triggerSlot = html`<slot name="trigger" @slotchange=${this.triggerController.handleSlotChange}></slot>`;
    if (!this.open && !this.keepingMounted) {
      return triggerSlot;
    }
    const initialFocus = this.initialFocus ?? (this.focusHeading ? () => this.headingElement : undefined);
    const modalLabel = this.heading || this.slottedHeadingText || this.label || this.getAttribute("aria-label") || "";
    const fallbackFocus = this.triggerController.trigger ?? this.fallbackReturnFocus;
    if (this.mobileDrawer && this.mobile.matches) {
      return html`${triggerSlot}<lustrous-bottom-sheet
          .open=${this.open}
          default-snap-point="1"
          ?scrim-blur=${this.scrimBlur}
          .dialogRole=${this.dialogRole}
          .returnFocus=${this.returnFocus}
          .fallbackReturnFocus=${fallbackFocus}
          .initialFocus=${initialFocus}
          label=${modalLabel}
          aria-description=${this.ariaDescription || nothing}
          @lustrous-close-request=${this.onModalCloseRequest}
          @lustrous-toggle=${this.onModalToggle}
          @lustrous-open-change-complete=${this.onModalOpenChangeComplete}
        >
          <div part="drawer" class="drawer-content" data-lustrous-prose-direction-reset="">
            ${this.renderDialogInner()}
          </div>
        </lustrous-bottom-sheet>`;
    }
    return html`${triggerSlot}<lustrous-modal
        .open=${this.open}
        ?scrim-blur=${this.scrimBlur}
        .dialogRole=${this.dialogRole}
        .returnFocus=${this.returnFocus}
        .fallbackReturnFocus=${fallbackFocus}
        .initialFocus=${initialFocus}
        label=${modalLabel}
        aria-description=${this.ariaDescription || nothing}
        @lustrous-close-request=${this.onModalCloseRequest}
        @lustrous-toggle=${this.onModalToggle}
        @lustrous-open-change-complete=${this.onModalOpenChangeComplete}
      >
        ${this.renderCard()}
      </lustrous-modal>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-dialog": LustrousDialog;
  }
}
