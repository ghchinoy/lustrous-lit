import { css, html, isServer, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { attrRules, toCss } from "../../internal/style-gen.js";
import "../../theme/events.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousFocusRing, lustrousStateLayer, lustrousType } from "../../theme/theme.js";
import { breakpoints, radius, type LustrousRadiusToken } from "../../theme/tokens.js";
import "../lustrous-badge/lustrous-badge.js";
import "../lustrous-button/lustrous-button.js";
import type { LustrousButtonVariant } from "../lustrous-button/lustrous-button.js";
import { close } from "../../icons/close.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";
import "../lustrous-icon-button/lustrous-icon-button.js";

registerCoreLustrousIcons({ close });

export type LustrousBannerVariant = "overlay" | "inline" | "info" | "positive" | "warning" | "error";
export type LustrousBannerLayout = "auto" | "column" | "row";
export type LustrousBannerMediaPlacement = "separate" | "inline-title";
export type LustrousBannerRowAlignment = "center" | "edges";
export type LustrousBannerTitleAs = "h2" | "h3" | "h4" | "p" | "div";
export type LustrousBannerAction = "primary" | "secondary";
export type LustrousBannerActionEvent = CustomEvent<{ action: LustrousBannerAction }>;

/**
 * `<lustrous-banner>` — Informational, promotional, or status banner rendered as a named `<section>` region.
 *
 * - Variants: `overlay` (default, elevated `surface-bright`), `inline` (`surface-dim`), `info`, `positive`, `warning`, `error`
 * - Layout: `auto` (single row when heading-only without actions, column otherwise), `row`, or `column`,
 *   plus responsive `mobile-layout="column"` and `row-alignment="center" | "edges"`
 * - Leading media: `slot="leading-media"` (custom content, taking precedence), `image-url`, or `icon`,
 *   placed `separate` or `inline-title`
 * - Heading element: `title-as="h2" | "h3" | "h4" | "p" | "div"` (falls back to `<div role="heading" aria-level>`)
 * - Actions & dismissal: `primary-action` / `secondary-action` with configurable variants and `aria-description`
 *   forwarding (`primary-action-description` / `secondary-action-description`), `clickable` surface, and `dismissible` close button.
 *
 * @slot - Extra content rendered beneath the description.
 * @slot leading-media - Custom leading media (takes precedence over `image-url` and `icon`). Avoid nesting interactive elements when `clickable` is set.
 * @fires lustrous-action - `CustomEvent<{ action: "primary" | "secondary" }>`.
 * @fires lustrous-click - `CustomEvent<void>` when `clickable` is set and the banner surface is activated.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "dismiss" }>` (cancelable; hides the banner unless canceled).
 * @csspart banner - The `<section>` banner container.
 * @csspart surface - The interactive `<button>` surface when `clickable` is set.
 */
@customElement("lustrous-banner")
export class LustrousBanner extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousStateLayer,
    css`
      :host {
        display: block;
      }
      [hidden] {
        display: none !important;
      }
      .banner {
        box-sizing: border-box;
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-l);
        width: 100%;
        padding: var(--lustrous-space-xl);
        border-radius: var(--lustrous-radius-xl);
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        box-shadow: var(--lustrous-elevation-level1);
        --lustrous-text-muted: var(--lustrous-color-on-surface-variant);
        --lustrous-surface-control: var(--lustrous-color-surface-container-high);
      }
      :host([variant="inline"]) .banner {
        background-color: var(--lustrous-color-surface-dim);
        --lustrous-surface-control: var(--lustrous-color-surface-bright);
        box-shadow: none;
      }
      :host([variant="info"]) .banner {
        background-color: var(--lustrous-color-primary-container);
        color: var(--lustrous-color-on-primary-container);
        --lustrous-text-muted: var(--lustrous-color-on-primary-container);
        --lustrous-surface-control: var(--lustrous-color-surface-bright);
        box-shadow: none;
      }
      :host([variant="positive"]) .banner {
        background-color: var(--lustrous-color-positive-container);
        color: var(--lustrous-color-on-positive-container);
        --lustrous-text-muted: var(--lustrous-color-on-positive-container);
        --lustrous-surface-control: var(--lustrous-color-surface-bright);
        box-shadow: none;
      }
      :host([variant="warning"]) .banner {
        background-color: var(--lustrous-color-warning-container);
        color: var(--lustrous-color-on-warning-container);
        --lustrous-text-muted: var(--lustrous-color-on-warning-container);
        --lustrous-surface-control: var(--lustrous-color-surface-bright);
        box-shadow: none;
      }
      :host([variant="error"]) .banner {
        background-color: var(--lustrous-color-error-container);
        color: var(--lustrous-color-on-error-container);
        --lustrous-text-muted: var(--lustrous-color-on-error-container);
        --lustrous-surface-control: var(--lustrous-color-surface-bright);
        box-shadow: none;
      }
      .banner.row {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
      .banner.row.edges {
        align-items: stretch;
        gap: var(--lustrous-space-s);
      }
      .top {
        display: flex;
        align-items: flex-start;
        gap: var(--lustrous-space-l);
        min-width: 0;
      }
      .banner.row .top {
        align-items: center;
        flex: 1 1 auto;
        min-width: 0;
      }
      .banner.row.edges .top {
        align-items: flex-start;
      }
      .media {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .media img {
        display: block;
        border-radius: var(--lustrous-radius-m);
        object-fit: cover;
      }
      :host([image-border-radius="none"]) .media img {
        object-fit: contain;
      }
      .text {
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-xs);
        flex: 1 1 auto;
        min-width: 0;
      }
      .column.dismissible .text {
        padding-inline-end: 40px;
      }
      .title-row {
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-s);
      }
      .title-badge {
        margin-inline-start: auto;
        flex-shrink: 0;
      }
      .heading {
        margin: 0;
        ${lustrousType("body-medium-emphasized")}
      }
      .description {
        margin: 0;
        ${lustrousType("body-medium")}
      }
      .has-heading .description {
        color: var(--lustrous-text-muted);
      }
      .actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--lustrous-space-s);
        flex-shrink: 0;
        flex-wrap: wrap;
        max-width: 100%;
        align-self: flex-end;
      }
      .banner.single-row .actions {
        align-self: center;
        justify-content: flex-start;
        max-width: none;
        flex-wrap: nowrap;
      }
      .banner.responsive-row .actions {
        align-self: center;
        justify-content: flex-end;
        max-width: none;
        flex-wrap: nowrap;
      }
      .banner.single-row.edges .actions,
      .banner.responsive-row.edges .actions {
        align-self: flex-end;
      }
      .close {
        flex-shrink: 0;
      }
      .column > .close {
        position: absolute;
        top: var(--lustrous-space-m);
        inset-inline-end: var(--lustrous-space-m);
        z-index: 1;
      }
      .row > .close {
        position: static;
        align-self: center;
      }
      .row.edges > .close {
        align-self: flex-start;
      }
      .banner.clickable {
        cursor: pointer;
      }
      .banner.clickable.row.dismissible {
        padding-inline-end: 52px;
      }
      .banner.clickable > .surface-btn {
        all: unset;
        box-sizing: border-box;
        position: absolute;
        inset: 0;
        z-index: 0;
        isolation: isolate;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        cursor: pointer;
      }
      .banner.clickable > .top {
        position: relative;
        z-index: 1;
        pointer-events: none;
      }
      .banner.clickable > .top ::slotted(a),
      .banner.clickable > .top ::slotted(button),
      .banner.clickable > .top ::slotted([tabindex]) {
        pointer-events: auto;
      }
      .banner.clickable > .close {
        z-index: 2;
      }
      .banner.clickable.row > .close {
        position: absolute;
        top: 50%;
        inset-inline-end: var(--lustrous-space-m);
        transform: translateY(-50%);
      }
      .banner.clickable.row.edges > .close {
        top: var(--lustrous-space-m);
        transform: none;
      }
      @media ${unsafeCSS(breakpoints.mobile)} {
        .banner.responsive-row,
        .banner.responsive-row.edges {
          flex-direction: column;
          justify-content: flex-start;
          align-items: stretch;
          gap: var(--lustrous-space-l);
        }
        .banner.clickable.responsive-row.dismissible {
          padding-inline-end: var(--lustrous-space-xl);
        }
        .banner.responsive-row .top {
          align-items: flex-start;
          flex-grow: 0;
        }
        .banner.responsive-row.dismissible .text {
          padding-inline-end: 40px;
        }
        .banner.responsive-row .actions,
        .banner.responsive-row.edges .actions {
          flex-wrap: wrap;
          max-width: 100%;
          align-self: flex-end;
        }
        .banner.responsive-row > .close,
        .banner.responsive-row.edges > .close {
          position: absolute;
          top: var(--lustrous-space-m);
          inset-inline-end: var(--lustrous-space-m);
          transform: none;
          z-index: 1;
        }
        .banner.clickable.responsive-row > .close,
        .banner.clickable.responsive-row.edges > .close {
          position: absolute;
          top: var(--lustrous-space-m);
          inset-inline-end: var(--lustrous-space-m);
          transform: none;
          z-index: 2;
        }
      }
      @media (forced-colors: active) {
        .banner {
          border: 1px solid CanvasText;
        }
        .surface-btn:focus-visible {
          outline-color: Highlight;
        }
      }
    `,
    toCss(
      attrRules(
        "image-border-radius",
        Object.fromEntries(Object.keys(radius).map((k) => [k, `border-radius: var(--lustrous-radius-${k});`])),
        ".media img",
      ),
    ),
  ];

  /** Banner heading; also provides the `<section>` region's accessible name. */
  @property() heading = "";
  /** ARIA heading level when `heading` is set and `title-as` is unset. @default 3 */
  @property({ type: Number, attribute: "heading-level" }) headingLevel = 3;
  /** Semantic HTML element used to render `heading`. Falls back to `<div role="heading" aria-level>` when unset. */
  @property({ attribute: "title-as" }) titleAs?: LustrousBannerTitleAs;
  /** Supporting body copy. */
  @property() description = "";
  /** Optional leading icon. */
  @property({ reflect: true }) icon?: LustrousIconName;
  /** Optional leading image URL. */
  @property({ attribute: "image-url" }) imageUrl = "";
  /** Explicit image width/height in px (defaults to `72` for `separate`, `24` for `inline-title`). */
  @property({ type: Number, attribute: "image-size" }) imageSize?: number;
  /** Alternative text for `image-url`. */
  @property({ attribute: "image-alt" }) imageAlt = "";
  /** Border radius token for `image-url` (`none` also switches `object-fit` to `contain`). */
  @property({ reflect: true, attribute: "image-border-radius" }) imageBorderRadius?: LustrousRadiusToken;
  /** Optional pill badge displayed at the trailing edge of the heading row. */
  @property() badge = "";
  /** Placement of leading icon, image, or `leading-media` slot. @default "separate" */
  @property({ reflect: true, attribute: "media-placement" }) mediaPlacement: LustrousBannerMediaPlacement = "separate";
  /** Visual surface treatment. @default "overlay" */
  @property({ reflect: true }) variant: LustrousBannerVariant = "overlay";
  /** Flex layout mode. @default "auto" */
  @property({ reflect: true }) layout: LustrousBannerLayout = "auto";
  /** Set to `"column"` to stack a row-layout banner on mobile (`<= 768px`). */
  @property({ reflect: true, attribute: "mobile-layout" }) mobileLayout?: "column";
  /** Vertical alignment of content, actions, and close button in row layout (`center` or `edges`). @default "center" */
  @property({ reflect: true, attribute: "row-alignment" }) rowAlignment: LustrousBannerRowAlignment = "center";
  /** Primary action button label. */
  @property({ attribute: "primary-action" }) primaryAction = "";
  /** Secondary action button label. */
  @property({ attribute: "secondary-action" }) secondaryAction = "";
  /** Button variant override for the primary action (defaults to `tonal` on `overlay` and `bright` on colored/inline variants). */
  @property({ attribute: "primary-action-variant" }) primaryActionVariant?: LustrousButtonVariant;
  /** Button variant for the secondary action. @default "on-surface" */
  @property({ attribute: "secondary-action-variant" }) secondaryActionVariant: LustrousButtonVariant = "on-surface";
  /** Accessible description for the primary action button, forwarded via `aria-description` onto `<lustrous-button>`. */
  @property({ attribute: "primary-action-description" }) primaryActionDescription = "";
  /** Accessible description for the secondary action button, forwarded via `aria-description` onto `<lustrous-button>`. */
  @property({ attribute: "secondary-action-description" }) secondaryActionDescription = "";
  /** Optional link URL for the primary action button (sanitized via `sanitizeHref()` in `<lustrous-button>`). */
  @property({ attribute: "primary-action-href" }) primaryActionHref?: string;
  /** Optional link target for the primary action button. */
  @property({ attribute: "primary-action-target" }) primaryActionTarget?: string;
  /** Optional link `rel` for the primary action button (defaults to `noopener noreferrer` for `_blank`). */
  @property({ attribute: "primary-action-rel" }) primaryActionRel?: string;
  /** Disables the primary action button. */
  @property({ type: Boolean, attribute: "primary-action-disabled" }) primaryActionDisabled = false;
  /** Optional link URL for the secondary action button (sanitized via `sanitizeHref()` in `<lustrous-button>`). */
  @property({ attribute: "secondary-action-href" }) secondaryActionHref?: string;
  /** Optional link target for the secondary action button. */
  @property({ attribute: "secondary-action-target" }) secondaryActionTarget?: string;
  /** Optional link `rel` for the secondary action button (defaults to `noopener noreferrer` for `_blank`). */
  @property({ attribute: "secondary-action-rel" }) secondaryActionRel?: string;
  /** Disables the secondary action button. */
  @property({ type: Boolean, attribute: "secondary-action-disabled" }) secondaryActionDisabled = false;
  /** Makes the entire banner surface a keyboard-operable `<button>` firing `lustrous-click`. */
  @property({ type: Boolean, reflect: true }) clickable = false;
  /** Shows a dismiss icon button. */
  @property({ type: Boolean, reflect: true }) dismissible = false;
  /** Accessible label for the dismiss button (defaults to `getLustrousLabels().dismiss`). */
  @property({ attribute: "close-label" }) closeLabel = "";

  @state() private hasSlotted = false;
  @state() private hasLeadingMediaSlot = false;
  @state() private hasActionsSlot = false;
  @state() private hasHeadingSlot = false;
  private readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);

  private static hasMeaningfulNodes(nodes: Iterable<Node>, mode: "default-raw" | "leading-raw" | "assigned"): boolean {
    for (const n of nodes) {
      if (n.nodeType === 1) {
        const slotName = (n as Element).getAttribute?.("slot") ?? "";
        if (mode === "default-raw") {
          if (!slotName) return true;
        } else if (mode === "leading-raw") {
          if (slotName === "leading-media") return true;
        } else {
          return true;
        }
      } else if (n.nodeType === 3 && (n.textContent?.trim() ?? "") !== "") {
        if (mode !== "leading-raw") return true;
      }
    }
    return false;
  }

  private syncDefaultSlot(slot?: HTMLSlotElement | null): void {
    if (isServer) return;
    const target = slot ?? (this.shadowRoot ? this.renderRoot.querySelector<HTMLSlotElement>("slot:not([name])") : null);
    if (target && typeof target.assignedNodes === "function") {
      this.hasSlotted = LustrousBanner.hasMeaningfulNodes(target.assignedNodes({ flatten: true }), "assigned");
      return;
    }
    if (this.childNodes && typeof this.childNodes[Symbol.iterator] === "function") {
      this.hasSlotted = LustrousBanner.hasMeaningfulNodes(this.childNodes, "default-raw");
    }
  }

  private syncLeadingMediaSlot(slot?: HTMLSlotElement | null): void {
    if (isServer) return;
    const target =
      slot ?? (this.shadowRoot ? this.renderRoot.querySelector<HTMLSlotElement>('slot[name="leading-media"]') : null);
    if (target && typeof target.assignedNodes === "function") {
      this.hasLeadingMediaSlot = LustrousBanner.hasMeaningfulNodes(target.assignedNodes({ flatten: true }), "assigned");
      return;
    }
    if (this.childNodes && typeof this.childNodes[Symbol.iterator] === "function") {
      this.hasLeadingMediaSlot = LustrousBanner.hasMeaningfulNodes(this.childNodes, "leading-raw");
    }
  }

  private syncNamedSlot(name: "actions" | "heading" | "media", slot?: HTMLSlotElement | null): boolean {
    if (isServer) return false;
    const target =
      slot ?? (this.shadowRoot ? this.renderRoot.querySelector<HTMLSlotElement>(`slot[name="${name}"]`) : null);
    if (target && typeof target.assignedNodes === "function") {
      return LustrousBanner.hasMeaningfulNodes(target.assignedNodes({ flatten: true }), "assigned");
    }
    if (this.childNodes && typeof this.childNodes[Symbol.iterator] === "function") {
      for (const n of this.childNodes) {
        if (n.nodeType === 1 && (n as Element).getAttribute?.("slot") === name) return true;
      }
    }
    return false;
  }

  private syncSlots(): void {
    this.syncDefaultSlot();
    this.syncLeadingMediaSlot();
    this.hasActionsSlot = this.syncNamedSlot("actions");
    this.hasHeadingSlot = this.syncNamedSlot("heading");
    if (!this.hasLeadingMediaSlot) {
      this.hasLeadingMediaSlot = this.syncNamedSlot("media");
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.syncSlots();
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!isServer && !this.hasUpdated && !this.arrivedWithShadowRoot && this.isConnected) {
      this.syncSlots();
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (this.isConnected && !this.arrivedWithShadowRoot) {
      this.syncSlots();
    }
  }

  private resolveLiveSlot(event: Event, selector: string): HTMLSlotElement | null {
    const current = event.currentTarget as HTMLSlotElement | null;
    const live =
      current?.isConnected && current.getRootNode() === this.renderRoot
        ? current
        : this.renderRoot.querySelector<HTMLSlotElement>(selector);
    return live?.isConnected && live.getRootNode() === this.renderRoot ? live : null;
  }

  private onDefaultSlotChange(e: Event): void {
    if (!this.isConnected) return;
    const slot = this.resolveLiveSlot(e, "slot:not([name])");
    if (!slot) return;
    this.syncDefaultSlot(slot);
  }

  private onLeadingMediaSlotChange(e: Event): void {
    if (!this.isConnected) return;
    const slot = this.resolveLiveSlot(e, 'slot[name="leading-media"]');
    if (slot) {
      this.syncLeadingMediaSlot(slot);
      if (!this.hasLeadingMediaSlot) {
        this.hasLeadingMediaSlot = this.syncNamedSlot("media");
      }
      return;
    }
    this.hasLeadingMediaSlot = this.syncNamedSlot("media");
  }

  private onActionsSlotChange(e: Event): void {
    if (!this.isConnected) return;
    const slot = this.resolveLiveSlot(e, 'slot[name="actions"]');
    this.hasActionsSlot = this.syncNamedSlot("actions", slot);
  }

  private onHeadingSlotChange(e: Event): void {
    if (!this.isConnected) return;
    const slot = this.resolveLiveSlot(e, 'slot[name="heading"]');
    this.hasHeadingSlot = this.syncNamedSlot("heading", slot);
  }

  private onAction(action: LustrousBannerAction) {
    this.dispatchEvent(
      new CustomEvent("lustrous-action", {
        detail: { action },
        bubbles: false,
        composed: false,
        cancelable: true,
      }),
    );
  }

  private onSurfaceClick() {
    this.dispatchEvent(new CustomEvent("lustrous-click", { bubbles: false, composed: false }));
  }

  private onClose(e: Event) {
    e.stopPropagation();
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason: "dismiss" },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) this.hidden = true;
  }

  private renderMedia(inline: boolean): TemplateResult | typeof nothing {
    if (this.imageUrl) {
      const size = this.imageSize ?? (inline ? 24 : 72);
      return html`<img src=${this.imageUrl} alt=${this.imageAlt} width=${size} height=${size} referrerpolicy="no-referrer" />`;
    }
    if (this.icon) return renderIcon(this.icon, inline ? "m" : "l");
    return nothing;
  }

  private renderHeading(): TemplateResult {
    switch (this.titleAs) {
      case "h2":
        return html`<h2 id="heading" class="heading">${this.heading}</h2>`;
      case "h3":
        return html`<h3 id="heading" class="heading">${this.heading}</h3>`;
      case "h4":
        return html`<h4 id="heading" class="heading">${this.heading}</h4>`;
      case "p":
        return html`<p id="heading" class="heading">${this.heading}</p>`;
      case "div":
        return html`<div id="heading" class="heading">${this.heading}</div>`;
      default:
        return html`<div id="heading" class="heading" role="heading" aria-level=${this.headingLevel}>
          ${this.heading}
        </div>`;
    }
  }

  protected override render() {
    const labels = getLustrousLabels();
    const hasActions = !this.clickable && !!(this.primaryAction || this.secondaryAction || this.hasActionsSlot);
    const autoRow = this.layout === "auto" && !this.description && !hasActions && !this.hasSlotted;
    const isRowLayout = this.layout === "row" || autoRow;
    const isResponsiveRow = isRowLayout && this.mobileLayout === "column";
    const isSingleRow = isRowLayout && !isResponsiveRow;
    const isEdgeAligned = isRowLayout && this.rowAlignment === "edges";
    const hasMedia = this.hasLeadingMediaSlot || !!(this.icon || this.imageUrl);
    const separate = this.mediaPlacement === "separate" || isRowLayout;
    const showLeadingMediaSeparate = this.hasLeadingMediaSlot && separate;
    const showLeadingMediaInline =
      this.hasLeadingMediaSlot && !separate && Boolean(this.heading || this.hasHeadingSlot || this.badge);
    const leadingMediaSlot = html`<slot name="leading-media" @slotchange=${this.onLeadingMediaSlotChange}></slot><slot name="media" @slotchange=${this.onLeadingMediaSlotChange}></slot>`;
    const brightControls = this.variant !== "overlay";
    const hasHeading = Boolean(this.heading.trim()) || this.hasHeadingSlot;
    const hasDescription = Boolean(this.description.trim());

    const layoutClasses = [
      isRowLayout ? "row" : "column",
      isSingleRow ? "single-row" : "",
      isResponsiveRow ? "responsive-row" : "",
      isEdgeAligned ? "edges" : "",
    ];
    const cls = [
      "banner",
      ...layoutClasses,
      this.dismissible ? "dismissible" : "",
      this.heading ? "has-heading" : "",
      this.clickable ? "clickable" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const topContent = html`<div class="top">
      ${hasMedia && separate
        ? html`<span class="media">${showLeadingMediaSeparate ? leadingMediaSlot : this.renderMedia(false)}</span>`
        : nothing}
      ${!showLeadingMediaSeparate && !showLeadingMediaInline
        ? html`<slot name="leading-media" hidden @slotchange=${this.onLeadingMediaSlotChange}></slot><slot name="media" hidden @slotchange=${this.onLeadingMediaSlotChange}></slot>`
        : nothing}
      <div class="text">
        ${this.heading || this.hasHeadingSlot || this.badge
          ? html`<div class="title-row">
              ${hasMedia && !separate
                ? html`<span class="media">${showLeadingMediaInline ? leadingMediaSlot : this.renderMedia(true)}</span>`
                : nothing}
              ${this.heading ? this.renderHeading() : nothing}
              <slot name="heading" @slotchange=${this.onHeadingSlotChange}></slot>
              ${this.badge ? html`<lustrous-badge class="title-badge">${this.badge}</lustrous-badge>` : nothing}
            </div>`
          : html`<slot name="heading" hidden @slotchange=${this.onHeadingSlotChange}></slot>`}
        ${this.description ? html`<p id="description" class="description">${this.description}</p>` : nothing}
        <slot @slotchange=${this.onDefaultSlotChange}></slot>
      </div>
    </div>`;

    const dismissButton = this.dismissible
      ? html`<lustrous-icon-button
          class="close"
          size="s"
          icon="close"
          variant=${brightControls ? "bright" : "tonal"}
          aria-label=${this.closeLabel || labels.dismiss}
          @click=${this.onClose}
        ></lustrous-icon-button>`
      : nothing;

    if (this.clickable) {
      const surfaceLabelledBy = hasHeading ? "heading" : hasDescription ? "description" : nothing;
      const surfaceDescribedBy = hasHeading && hasDescription ? "description" : nothing;
      const surfaceAriaLabel =
        hasHeading || hasDescription ? nothing : this.badge.trim() || labels.notificationBanner;
      return html`<section part="banner" class=${cls} aria-label=${this.heading || labels.notificationBanner}>
        <button
          type="button"
          part="surface"
          class="surface-btn state-layer focus-ring"
          aria-labelledby=${surfaceLabelledBy}
          aria-describedby=${surfaceDescribedBy}
          aria-label=${surfaceAriaLabel}
          @click=${this.onSurfaceClick}
        ></button>
        ${topContent}
        ${dismissButton}
      </section>`;
    }

    const primaryDesc = this.primaryActionDescription.trim();
    const secondaryDesc = this.secondaryActionDescription.trim();
    const resolvedPrimaryVariant = this.primaryActionVariant ?? (brightControls ? "bright" : "tonal");

    return html`<section part="banner" class=${cls} aria-label=${this.heading || labels.notificationBanner}>
      ${topContent}
      ${hasActions
        ? html`<div class="actions">
            <slot name="actions" @slotchange=${this.onActionsSlotChange}>
              ${this.secondaryAction
                ? html`<lustrous-button
                    size="m"
                    variant=${this.secondaryActionVariant}
                    href=${this.secondaryActionHref ?? nothing}
                    target=${this.secondaryActionTarget ?? nothing}
                    rel=${this.secondaryActionRel ?? nothing}
                    ?disabled=${this.secondaryActionDisabled}
                    aria-description=${secondaryDesc || nothing}
                    @click=${() => this.onAction("secondary")}
                    >${this.secondaryAction}</lustrous-button
                  >`
                : nothing}
              ${this.primaryAction
                ? html`<lustrous-button
                    size="m"
                    variant=${resolvedPrimaryVariant}
                    href=${this.primaryActionHref ?? nothing}
                    target=${this.primaryActionTarget ?? nothing}
                    rel=${this.primaryActionRel ?? nothing}
                    ?disabled=${this.primaryActionDisabled}
                    aria-description=${primaryDesc || nothing}
                    @click=${() => this.onAction("primary")}
                    >${this.primaryAction}</lustrous-button
                  >`
                : nothing}
            </slot>
          </div>`
        : html`<slot name="actions" hidden @slotchange=${this.onActionsSlotChange}></slot>`}
      ${dismissButton}
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-banner": LustrousBanner;
  }
}
