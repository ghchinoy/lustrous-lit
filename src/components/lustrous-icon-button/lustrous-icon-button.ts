import { css, html, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { getLustrousLabels } from "../../theme/labels.js";
import "../lustrous-badge-indicator/lustrous-badge-indicator.js";
import "../lustrous-spinner/lustrous-spinner.js";
import { LustrousButtonBase, lustrousButtonStyles, type LustrousButtonSize, type LustrousButtonVariant } from "../lustrous-button/button-base.js";
import { renderChevron, type LustrousChevronDirection } from "../lustrous-chevron-icon/lustrous-chevron-icon.js";
import { bolt } from "../../icons/bolt.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ bolt });

export type LustrousIconButtonVariant = Exclude<LustrousButtonVariant, "primary">;
export type LustrousIconButtonSize = LustrousButtonSize;

const ICON_SIZE = { m: "m", s: "s", xs: "xs" } as const;

/**
 * `<lustrous-icon-button>` — Circular icon-only action button (`aria-label` required).
 *
 * @csspart button - The native `<button>` or `<a>`.
 * @csspart badge - Optional unread dot (`lustrous-badge-indicator`).
 */
@customElement("lustrous-icon-button")
export class LustrousIconButton extends LustrousButtonBase {
  static override styles = [
    ...lustrousButtonStyles,
    css`
      :host {
        flex-shrink: 0;
      }
      .btn {
        padding: 0;
        gap: 0;
        border-radius: var(--lustrous-radius-full);
      }
      .size-m {
        width: var(--lustrous-icon-button-size-m);
        height: var(--lustrous-icon-button-size-m);
      }
      .size-s {
        width: var(--lustrous-icon-button-size-s);
        height: var(--lustrous-icon-button-size-s);
      }
      .size-xs {
        width: var(--lustrous-icon-button-size-xs);
        height: var(--lustrous-icon-button-size-xs);
      }
      .badge {
        position: absolute;
        z-index: 1;
        top: var(--_badge-offset);
        inset-inline-end: var(--_badge-offset);
      }
      .size-m .badge {
        --_badge-offset: 0px;
      }
      .size-s .badge {
        --_badge-offset: -4px;
      }
      .size-xs .badge {
        --_badge-offset: -6px;
      }
      @media (max-width: 768px) {
        .size-s {
          min-width: var(--_lustrous-compact-s-min-target, 44px);
          min-height: var(--_lustrous-compact-s-min-target, 44px);
        }
      }
      /* Expands invisible hit area to 44x44px on compact s/xs buttons without changing visual layout (WCAG 2.2 SC 2.5.8). */
      :host([touch-target]) .btn::before {
        content: "";
        position: absolute;
        inset: 50%;
        width: max(100%, 44px);
        height: max(100%, 44px);
        transform: translate(-50%, -50%);
      }
    `,
  ];

  @property({ reflect: true }) icon: LustrousIconName = "bolt";
  @property({ reflect: true, attribute: "collapsed-direction" }) collapsedDirection: LustrousChevronDirection = "down";
  @property({ reflect: true }) variant: LustrousIconButtonVariant = "on-surface";
  @property({ reflect: true }) size: LustrousIconButtonSize = "m";
  /** Render the icon filled when a filled glyph variant exists; unmapped icons fall back to stroked paths. */
  @property({ type: Boolean, reflect: true, attribute: "icon-filled" }) iconFilled = false;
  @property({ type: Boolean, reflect: true }) muted = false;
  @property({ type: Boolean, reflect: true }) badge = false;
  /** Accessible description exposed via `aria-describedby` when `badge` is set (defaults to `getLustrousLabels().unreadNotification`). */
  @property({ attribute: "badge-label" }) badgeLabel = "";
  /** Shows an inline spinner, sets `aria-busy="true"`, and suppresses click activation while busy. */
  @property({ type: Boolean, reflect: true }) loading = false;
  /** Expands the invisible hit target to `44x44px` on compact `s`/`xs` buttons without shifting visual layout. */
  @property({ type: Boolean, reflect: true, attribute: "touch-target" }) touchTarget = false;

  protected override isBusy(): boolean {
    return this.loading;
  }

  protected stateClasses(): string {
    return "";
  }

  protected override buttonAriaDescribedBy(): string | undefined {
    return this.badge ? "badge-desc" : undefined;
  }

  protected override renderExtraDescriptions(): TemplateResult | typeof nothing {
    if (!this.badge) return nothing;
    const text = this.badgeLabel.trim() || getLustrousLabels().unreadNotification;
    return html`<span id="badge-desc" class="sr-only">${text}</span>`;
  }

  override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (!this.label) {
      console.warn("<lustrous-icon-button> requires an aria-label attribute.", this);
    }
  }

  protected override render() {
    return this.renderControl(
      `variant-${this.variant} size-${this.size} ${this.muted ? "muted" : ""} ${this.stateClasses()}`,
      html`${this.loading
        ? html`<lustrous-spinner size="xs"></lustrous-spinner>`
        : this.expanded !== undefined
          ? renderChevron(this.expanded, ICON_SIZE[this.size], this.collapsedDirection)
          : renderIcon(this.icon, ICON_SIZE[this.size], undefined, this.iconFilled)}${this.badge
        ? html`<lustrous-badge-indicator class="badge" part="badge"></lustrous-badge-indicator>`
        : nothing}`,
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-icon-button": LustrousIconButton;
  }
}
