import { css, html, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousTextWrap, lustrousType } from "../../theme/theme.js";
import { renderIcon, type LustrousIconName } from "../../icons/runtime.js";

export type LustrousBadgeTone =
  | "default"
  | "accent"
  | "positive"
  | "warning"
  | "error"
  | "cobalt"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "teal";

export type LustrousBadgeVariant = "default" | "inverse";
export type LustrousBadgeSize = "default" | "compact";

/**
 * `<lustrous-badge>` — Compact 24px pill badge supporting `variant="inverse"`
 * (`on-surface` background / `surface` foreground for `tone="default"`), `size="compact"`
 * (12px bold uppercase pill), semantic and dual-theme categorical tones
 * (`cobalt`, `emerald`, `amber`, `rose`, `violet`, `teal`), and an optional icon.
 *
 * @slot - Badge label text.
 * @csspart badge - The pill element.
 */
@customElement("lustrous-badge")
export class LustrousBadge extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: inline-flex;
        max-width: 100%;
      }
      .pill {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--lustrous-space-xs);
        min-height: 24px;
        max-width: 100%;
        padding: 2px var(--lustrous-space-s);
        border-radius: var(--lustrous-radius-full);
        text-align: center;
        ${lustrousTextWrap}
        ${lustrousType("body-small-emphasized")}
      }
      .tone-default {
        background: var(--lustrous-color-surface-container-high);
        color: var(--lustrous-color-on-surface);
      }
      .tone-default.variant-inverse {
        background-color: var(--lustrous-color-on-surface);
        color: var(--lustrous-color-surface);
        --lustrous-text-muted: color-mix(in srgb, var(--lustrous-color-surface) 72%, var(--lustrous-color-on-surface));
      }
      .pill.size-compact {
        height: auto;
        min-height: 12px;
        padding-block: 2px;
        padding-inline: var(--lustrous-space-xs);
        box-sizing: border-box;
        font-family: var(--lustrous-font-body);
        font-size: 8px;
        font-weight: 700;
        font-variation-settings: "wdth" 100, "slnt" 0, "ROND" 0, "wght" 700;
        letter-spacing: 0.03em;
        line-height: 1.25;
        text-transform: uppercase;
      }
      .compact-label {
        display: inline;
        ${lustrousTextWrap}
      }
      .tone-accent {
        background: var(--lustrous-color-accent-container);
        color: var(--lustrous-color-on-accent-container);
      }
      .tone-positive {
        background: var(--lustrous-color-positive-container);
        color: var(--lustrous-color-on-positive-container);
      }
      .tone-warning {
        background: var(--lustrous-color-warning-container);
        color: var(--lustrous-color-on-warning-container);
      }
      .tone-error {
        background: var(--lustrous-color-error-container);
        color: var(--lustrous-color-on-error-container);
      }
      .tone-cobalt {
        background: var(--lustrous-color-category-cobalt);
        color: var(--lustrous-color-on-category-cobalt);
      }
      .tone-emerald {
        background: var(--lustrous-color-category-emerald);
        color: var(--lustrous-color-on-category-emerald);
      }
      .tone-amber {
        background: var(--lustrous-color-category-amber);
        color: var(--lustrous-color-on-category-amber);
      }
      .tone-rose {
        background: var(--lustrous-color-category-rose);
        color: var(--lustrous-color-on-category-rose);
      }
      .tone-violet {
        background: var(--lustrous-color-category-violet);
        color: var(--lustrous-color-on-category-violet);
      }
      .tone-teal {
        background: var(--lustrous-color-category-teal);
        color: var(--lustrous-color-on-category-teal);
      }
      @media (forced-colors: active) {
        .pill {
          outline: 1px solid currentColor;
          outline-offset: -1px;
        }
      }
    `,
  ];

  /** Semantic or categorical tone. @default "default" */
  @property({ reflect: true }) tone: LustrousBadgeTone = "default";
  /** Surface variant when `tone="default"` (`default` tonal surface, or high-contrast `inverse`). @default "default" */
  @property({ reflect: true }) variant: LustrousBadgeVariant = "default";
  /** Density and typography scale (`default` 24px pill, or `compact` 12px uppercase pill). @default "default" */
  @property({ reflect: true }) size: LustrousBadgeSize = "default";
  /** Optional decorative leading icon. */
  @property({ reflect: true }) icon?: LustrousIconName;

  protected override render() {
    const compact = this.size === "compact";
    return html`
      <span part="badge" class="pill tone-${this.tone} variant-${this.variant} size-${this.size}">
        ${this.icon ? renderIcon(this.icon, compact ? 10 : 13) : nothing}
        ${compact ? html`<span class="compact-label"><slot></slot></span>` : html`<slot></slot>`}
      </span>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-badge": LustrousBadge;
  }
}
