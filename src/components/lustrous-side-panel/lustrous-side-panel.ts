import { css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { lustrousSrOnly } from "../../internal/a11y.js";
import { DocumentListenersController } from "../../internal/document-listeners.js";
import { composedContains } from "../../internal/floating.js";
import { hasOpenModal } from "../../internal/modal-registry.js";
import { attrRules, paddingValues, toCss } from "../../internal/style-gen.js";
import "../../theme/events.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousShortcutScopeController } from "../../internal/shortcut-scope.js";
import { lustrousBase } from "../../theme/theme.js";
import { radius, type LustrousRadiusToken } from "../../theme/tokens.js";
import type { LustrousPaddingValue } from "../lustrous-box/lustrous-box.js";
import "../lustrous-scrollable-box/lustrous-scrollable-box.js";
import type { LustrousScrollableBoxScrim } from "../lustrous-scrollable-box/lustrous-scrollable-box.js";

export type LustrousSidePanelPresentation = "split" | "takeover";
export type LustrousSidePanelSide = "inline-end" | "inline-start";
export type LustrousSidePanelRootTag = "aside" | "div";
/** Landmark role override when `root-tag="div"` (named `panelRole` to avoid shadowing `HTMLElement.role`). */
export type LustrousSidePanelRole = "complementary" | "main" | "region";

/**
 * `<lustrous-side-panel>` — Persistent complementary panel beside or over main content:
 * an `<aside aria-label>` landmark by default, or a `<div>` (`root-tag="div"`) with an optional `panel-role`.
 *
 * - `presentation="split"` (desktop): framed `surface-bright` card with `border`, `margin`,
 *   `border-radius`, optional `shadow`, and directional lateral entrance animation.
 * - `presentation="takeover"` (mobile): edge-to-edge surface activating a `LustrousShortcutScopeController`
 *   so Escape requests dismissal from anywhere in the document while yielding to open modal dialogs.
 *
 * @slot header - Fixed header above the scrolling body.
 * @slot - Panel body content.
 * @slot footer - Fixed footer below the scrolling body.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "escape" }>` (cancelable). Host controls `open`.
 * @csspart aside - Backward-compatible alias for the root `<aside>` / `<div>` container.
 * @csspart panel - The root `<aside>` / `<div>` container.
 * @csspart card - The panel card surface.
 * @csspart body - The body container (`<lustrous-scrollable-box>` or unscrolled `<div>`).
 */
@customElement("lustrous-side-panel")
export class LustrousSidePanel extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousSrOnly,
    css`
      :host {
        display: block;
        height: 100%;
        min-height: 0;
      }
      :host(:not([open])) {
        display: none;
      }
      .panel {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 100%;
        outline: none;
      }
      .panel:focus-visible .card {
        outline: 2.5px solid var(--lustrous-color-on-surface);
        outline-offset: 2px;
      }
      .card {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        overflow: hidden;
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        animation-duration: var(--lustrous-duration-medium300);
        animation-fill-mode: both;
        animation-timing-function: var(--lustrous-easing-standard);
        animation-name: lustrous-side-panel-in-takeover;
        transform-origin: 50% 50%;
      }
      .split .card {
        margin: var(--lustrous-space-m);
        border: 1px solid var(--lustrous-color-outline-variant);
        border-radius: var(--lustrous-radius-2xl);
        animation-duration: var(--lustrous-duration-medium400);
        animation-timing-function: var(--lustrous-easing-emphasized-decelerate);
        animation-name: lustrous-side-panel-in-split-end;
        transform-origin: 100% 50%;
      }
      :host([border="false"]) .split .card {
        border: 0;
      }
      :host([shadow]:not([shadow="false"]):not([shadow="2"])) .split .card {
        box-shadow: var(--lustrous-elevation-level1);
      }
      :host([shadow="2"]) .split .card {
        box-shadow: var(--lustrous-elevation-level2);
      }
      .split.start .card {
        animation-name: lustrous-side-panel-in-split-start;
        transform-origin: 0% 50%;
      }
      .split.end .card:dir(rtl) {
        animation-name: lustrous-side-panel-in-split-start;
        transform-origin: 0% 50%;
      }
      .split.start .card:dir(rtl) {
        animation-name: lustrous-side-panel-in-split-end;
        transform-origin: 100% 50%;
      }
      .header,
      .footer {
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
      }
      .header[hidden],
      .footer[hidden] {
        display: none;
      }
      lustrous-scrollable-box {
        flex: 1 1 0;
        min-height: 0;
      }
      .body-unscrolled {
        display: flex;
        flex-direction: column;
        flex: 1 1 0;
        min-height: 0;
        width: 100%;
        overflow: hidden;
        position: relative;
      }
      @keyframes lustrous-side-panel-in-split-end {
        from {
          opacity: 0;
          transform: translateX(24px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateX(0) scale(1);
        }
      }
      @keyframes lustrous-side-panel-in-split-start {
        from {
          opacity: 0;
          transform: translateX(-24px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateX(0) scale(1);
        }
      }
      @keyframes lustrous-side-panel-in-takeover {
        from {
          opacity: 0;
          transform: scale(0.96);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .card,
        .split .card,
        .split.start .card,
        .split.end .card:dir(rtl),
        .split.start .card:dir(rtl) {
          animation: none;
        }
      }
      @media (forced-colors: active) {
        .card {
          border: 1px solid CanvasText;
        }
      }
    `,
    toCss(
      attrRules(
        "margin",
        Object.fromEntries(Object.entries(paddingValues()).map(([k, v]) => [k, `margin: ${v};`])),
        ".split .card",
      ),
      attrRules(
        "border-radius",
        Object.fromEntries(Object.keys(radius).map((k) => [k, `border-radius: var(--lustrous-radius-${k});`])),
        ".split .card",
      ),
    ),
  ];

  @property({ type: Boolean, reflect: true }) open = false;
  /**
   * Element tag for the side panel root container. Pass `"div"` when swapping landmark roles
   * dynamically or nesting inside an enclosing `<main>` landmark. When `"div"`, `aria-label` is
   * attached only if `panel-role` is set. @default "aside"
   */
  @property({ reflect: true, attribute: "root-tag" }) rootTag: LustrousSidePanelRootTag = "aside";
  /**
   * Optional landmark role override when `root-tag="div"` (named `panel-role` to avoid shadowing
   * `HTMLElement.role`). Ignored when `root-tag="aside"`.
   */
  @property({ reflect: true, attribute: "panel-role" }) panelRole?: LustrousSidePanelRole;
  @property({ reflect: true }) presentation: LustrousSidePanelPresentation = "split";
  /**
   * Whether opening the panel moves focus to `.panel` (and suppresses the polite open announcement).
   * Defaults to `true` when `presentation="takeover"` and `false` when `presentation="split"`.
   * Set `focus-on-open="false"` to opt out in `takeover` mode, or `focus-on-open` to opt in for `split`.
   */
  @property({
    attribute: "focus-on-open",
    converter: {
      fromAttribute: (v: string | null) => (v === null ? undefined : v !== "false"),
    },
  })
  focusOnOpen?: boolean;
  @property({ reflect: true }) side: LustrousSidePanelSide = "inline-end";
  /** Accessible name applied as `aria-label` on `<aside>` (or on `root-tag="div"` when `panel-role` is set) and as the default polite `announcement`. */
  @property() label = "";
  @property() announcement?: string;
  @property({ attribute: false }) returnFocus?: HTMLElement | null;

  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  border = true;

  @property({ reflect: true }) shadow?: "" | "1" | "2";
  @property({ reflect: true }) margin?: LustrousPaddingValue;
  /** Corner radius of the card in `split` (radius token). Ignored in `takeover`. @default "2xl" */
  @property({ reflect: true, attribute: "border-radius" }) borderRadius?: LustrousRadiusToken;
  /** Whether pressing Escape fires `lustrous-close-request`. Set `close-on-escape="false"` to disable. @default true */
  @property({
    reflect: true,
    attribute: "close-on-escape",
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  closeOnEscape = true;

  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  scrollable = true;

  @property({ reflect: true }) scrim: LustrousScrollableBoxScrim | "true" | "false" = "both";

  @query(".panel") private panelEl?: HTMLElement;
  @state() private liveMessage = "";
  private previousFocus: HTMLElement | null = null;
  private escapeOwnedByModal = false;
  private readonly shortcutScope = new LustrousShortcutScopeController(this, { active: false });
  private readonly documentListeners = new DocumentListenersController(this, {
    active: false,
    listeners: [
      { type: "keydown", listener: (e) => this.onEscapeCapture(e), options: true },
      { type: "keydown", listener: (e) => this.onDocumentKeydown(e) },
    ],
    onDeactivate: () => {
      this.escapeOwnedByModal = false;
    },
  });

  override connectedCallback(): void {
    super.connectedCallback();
    this.shortcutScope.setActive(this.open && this.presentation === "takeover");
    this.documentListeners.setActive(this.open && this.closeOnEscape);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.open) this.restoreFocus(true);
  }

  private static activeElement(): Element | null {
    let a: Element | null = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  private restoreFocus(removed = false): void {
    const active = LustrousSidePanel.activeElement();
    const lost =
      !active ||
      active === document.body ||
      active === document.documentElement ||
      composedContains(this, active) ||
      (removed && !active.isConnected);
    const target = this.returnFocus?.isConnected
      ? this.returnFocus
      : this.previousFocus?.isConnected
        ? this.previousFocus
        : null;
    this.previousFocus = null;
    if (lost && target) target.focus({ preventScroll: true });
  }

  private focusInside(): boolean {
    return this.matches(":focus-within") || composedContains(this, LustrousSidePanel.activeElement());
  }

  private requestClose(e: KeyboardEvent): void {
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason: "escape" },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) e.preventDefault();
  }

  private onEscapeCapture = (e: KeyboardEvent): void => {
    if (!this.open || !this.closeOnEscape || e.key !== "Escape") return;
    if (hasOpenModal(this.ownerDocument)) {
      this.escapeOwnedByModal = true;
      return;
    }
    if (this.presentation !== "takeover" && !this.focusInside()) {
      this.escapeOwnedByModal = false;
      return;
    }
    this.escapeOwnedByModal = LustrousSidePanel.eventInExternalModal(e);
  };

  private onDocumentKeydown = (e: KeyboardEvent): void => {
    if (!this.open || !this.closeOnEscape || e.key !== "Escape" || e.defaultPrevented || this.escapeOwnedByModal) {
      return;
    }
    if ((this.presentation === "takeover" || this.focusInside()) && this.shortcutScope.canHandleEscape(e)) {
      this.requestClose(e);
    }
  };

  /** Detects non-Lustrous open modal `<dialog>` or modal `[popover]` elements along the event's composed path in O(depth). */
  private static eventInExternalModal(e: KeyboardEvent): boolean {
    for (const node of e.composedPath()) {
      if (
        node instanceof Element &&
        node.matches('dialog:modal:not([data-ending-style]), [aria-modal="true"]:popover-open')
      ) {
        return true;
      }
    }
    return false;
  }

  private get shouldFocusOnOpen(): boolean {
    return this.focusOnOpen ?? this.presentation === "takeover";
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("open") || changed.has("presentation")) {
      this.shortcutScope.setActive(this.open && this.presentation === "takeover");
    }
    if (changed.has("open") || changed.has("closeOnEscape")) {
      this.documentListeners.setActive(this.open && this.closeOnEscape);
    }
    if (changed.has("open") && this.open && changed.get("open") === false && typeof document !== "undefined") {
      const a = LustrousSidePanel.activeElement();
      this.previousFocus = a instanceof HTMLElement ? a : null;
    }
    if (
      changed.has("open") ||
      changed.has("focusOnOpen") ||
      changed.has("presentation") ||
      changed.has("announcement") ||
      changed.has("label")
    ) {
      this.liveMessage = this.open && !this.shouldFocusOnOpen ? (this.announcement ?? this.label) : "";
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (!changed.has("open")) return;
    const was = changed.get("open") as boolean | undefined;
    if (this.open && !was) {
      if (was === undefined && !this.previousFocus) {
        const a = LustrousSidePanel.activeElement();
        this.previousFocus = a instanceof HTMLElement ? a : null;
      }
      if (this.shouldFocusOnOpen) this.panelEl?.focus({ preventScroll: true });
    } else if (!this.open && was) {
      this.restoreFocus();
    }
  }

  private get hasHeader(): boolean {
    return typeof this.querySelector === "function" && !!this.querySelector(":scope > [slot=header]");
  }

  private get hasFooter(): boolean {
    return typeof this.querySelector === "function" && !!this.querySelector(":scope > [slot=footer]");
  }

  protected override render() {
    const cls = `panel ${this.presentation} ${this.side === "inline-start" ? "start" : "end"}`;
    const isDiv = this.rootTag === "div";
    const resolvedRole = isDiv && this.panelRole ? this.panelRole : undefined;
    const resolvedAriaLabel = !isDiv || resolvedRole !== undefined ? this.label || nothing : nothing;
    const card = html`<div part="card" class="card">
      <div class="header" ?hidden=${!this.hasHeader}>
        <slot name="header" @slotchange=${() => this.requestUpdate()}></slot>
      </div>
      ${this.scrollable
        ? html`<lustrous-scrollable-box part="body" height="full" scrim=${this.scrim}
            ><slot></slot
          ></lustrous-scrollable-box>`
        : html`<div part="body" class="body-unscrolled"><slot></slot></div>`}
      <div class="footer" ?hidden=${!this.hasFooter}>
        <slot name="footer" @slotchange=${() => this.requestUpdate()}></slot>
      </div>
    </div>`;
    return html`<div class="sr-only" role="status" aria-live="polite" aria-atomic="true">${this.liveMessage}</div>
      ${this.open
        ? isDiv
          ? html`<div
              part="aside panel"
              class=${cls}
              role=${resolvedRole ?? nothing}
              aria-label=${resolvedAriaLabel}
              tabindex="-1"
            >
              ${card}
            </div>`
          : html`<aside part="aside panel" class=${cls} aria-label=${this.label || nothing} tabindex="-1">
              ${card}
            </aside>`
        : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-side-panel": LustrousSidePanel;
  }
}
