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
        padding: 0;
        gap: 0;
      }
      .surface-btn {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-l);
        width: 100%;
        padding: var(--lustrous-space-xl);
        border-radius: inherit;
        color: inherit;
        text-align: start;
        cursor: pointer;
      }
      .banner.clickable.row .surface-btn {
        flex-direction: row;
        align-items: center;
      }
      .banner.clickable.row.edges .surface-btn {
        align-items: stretch;
        gap: var(--lustrous-space-s);
      }
      .banner.clickable.row.dismissible .surface-btn {
        padding-inline-end: 52px;
      }
      .banner.clickable.row > .close {
        position: absolute;
        top: 50%;
        inset-inline-end: var(--lustrous-space-m);
        transform: translateY(-50%);
        z-index: 1;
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
        .banner.clickable.responsive-row,
        .banner.clickable.responsive-row.edges {
          gap: 0;
        }
        .banner.clickable.responsive-row .surface-btn,
        .banner.clickable.responsive-row.edges .surface-btn {
          flex-direction: column;
          align-items: stretch;
          gap: var(--lustrous-space-l);
        }
        .banner.clickable.responsive-row.dismissible .surface-btn {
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
        .banner.responsive-row.edges > .close,
        .banner.clickable.responsive-row > .close,
        .banner.clickable.responsive-row.edges > .close {
          position: absolute;
          top: var(--lustrous-space-m);
          inset-inline-end: var(--lustrous-space-m);
          transform: none;
          z-index: 1;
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
  /** Makes the entire banner surface a keyboard-operable `<button>` firing `lustrous-click`. */
  @property({ type: Boolean, reflect: true }) clickable = false;
  /** Shows a dismiss icon button. */
  @property({ type: Boolean, reflect: true }) dismissible = false;
  /** Accessible label for the dismiss button (defaults to `getLustrousLabels().dismiss`). */
  @property({ attribute: "close-label" }) closeLabel = "";

  @state() private hasSlotted = false;
  @state() private hasLeadingMediaSlot = false;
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

  private syncSlots(): void {
    this.syncDefaultSlot();
    this.syncLeadingMediaSlot();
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
    if (!slot) return;
    this.syncLeadingMediaSlot(slot);
  }

  private onAction(action: LustrousBannerAction) {
    this.dispatchEvent(
      new CustomEvent("lustrous-action", {
        detail: { action },
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );
  }

  private onSurfaceClick() {
    this.dispatchEvent(new CustomEvent("lustrous-click", { bubbles: true, composed: true }));
  }

  private onClose(e: Event) {
    e.stopPropagation();
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason: "dismiss" },
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) this.hidden = true;
  }

  private renderMedia(inline: boolean): TemplateResult | typeof nothing {
    if (this.imageUrl) {
      const size = this.imageSize ?? (inline ? 24 : 72);
      return html`<img src=${this.imageUrl} alt=${this.imageAlt} width=${size} height=${size} />`;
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
    const hasActions = !this.clickable && !!(this.primaryAction || this.secondaryAction);
    const autoRow = this.layout === "auto" && !this.description && !hasActions && !this.hasSlotted;
    const isRowLayout = this.layout === "row" || autoRow;
    const isResponsiveRow = isRowLayout && this.mobileLayout === "column";
    const isSingleRow = isRowLayout && !isResponsiveRow;
    const isEdgeAligned = isRowLayout && this.rowAlignment === "edges";
    const hasMedia = this.hasLeadingMediaSlot || !!(this.icon || this.imageUrl);
    const separate = this.mediaPlacement === "separate" || isRowLayout;
    const showLeadingMediaSeparate = this.hasLeadingMediaSlot && separate;
    const showLeadingMediaInline = this.hasLeadingMediaSlot && !separate && Boolean(this.heading || this.badge);
    const leadingMediaSlot = html`<slot name="leading-media" @slotchange=${this.onLeadingMediaSlotChange}></slot>`;
    const brightControls = this.variant !== "overlay";
    const hasHeading = Boolean(this.heading.trim());
    const hasDescription = Boolean(this.description.trim());
    const hasRenderedImageAlt =
      !this.hasLeadingMediaSlot &&
      Boolean(this.imageUrl) &&
      this.imageAlt.trim().length > 0 &&
      (isRowLayout || separate || hasHeading || Boolean(this.badge));
    const hasRenderedCustomLeadingMedia =
      this.hasLeadingMediaSlot && (isRowLayout || separate || hasHeading || Boolean(this.badge));
    const hasAccessibleContent =
      hasHeading ||
      Boolean(this.badge.trim()) ||
      hasDescription ||
      this.hasSlotted ||
      hasRenderedImageAlt ||
      hasRenderedCustomLeadingMedia;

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
        ? html`<slot name="leading-media" hidden @slotchange=${this.onLeadingMediaSlotChange}></slot>`
        : nothing}
      <div class="text">
        ${this.heading || this.badge
          ? html`<div class="title-row">
              ${hasMedia && !separate
                ? html`<span class="media">${showLeadingMediaInline ? leadingMediaSlot : this.renderMedia(true)}</span>`
                : nothing}
              ${this.heading ? this.renderHeading() : nothing}
              ${this.badge ? html`<lustrous-badge class="title-badge">${this.badge}</lustrous-badge>` : nothing}
            </div>`
          : nothing}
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
      return html`<section part="banner" class=${cls} aria-label=${this.heading || labels.notificationBanner}>
        <button
          type="button"
          part="surface"
          class="surface-btn state-layer focus-ring"
          aria-label=${hasAccessibleContent ? nothing : labels.notificationBanner}
          @click=${this.onSurfaceClick}
        >
          ${topContent}
        </button>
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
            ${this.secondaryAction
              ? html`<lustrous-button
                  size="m"
                  variant=${this.secondaryActionVariant}
                  aria-description=${secondaryDesc || nothing}
                  @click=${() => this.onAction("secondary")}
                  >${this.secondaryAction}</lustrous-button
                >`
              : nothing}
            ${this.primaryAction
              ? html`<lustrous-button
                  size="m"
                  variant=${resolvedPrimaryVariant}
                  aria-description=${primaryDesc || nothing}
                  @click=${() => this.onAction("primary")}
                  >${this.primaryAction}</lustrous-button
                >`
              : nothing}
          </div>`
        : nothing}
      ${dismissButton}
    </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-banner": LustrousBanner;
  }
}
