import { css, html, isServer, nothing, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { estimateProseDirection, renderIsolatedTechnicalTokens, resolveDirection } from "../../internal/bidi.js";
import { toCss } from "../../internal/style-gen.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import {
  lustrousBase,
  lustrousFocusRing,
  lustrousStateLayer,
  lustrousTextWrap,
  lustrousType,
} from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import "../lustrous-button/lustrous-button.js";
import { arrowForward } from "../../icons/arrowForward.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ arrowForward });

export type LustrousElicitationVariant = "single" | "binary" | "multiple";
export type LustrousElicitationHeadingLevel = 2 | 3 | 4 | 5 | 6;

export interface LustrousElicitationItem {
  label: string;
  /** Overrides `item-icon` for this card. */
  icon?: LustrousIconName;
}

/** Detail of `lustrous-select` emitted by `<lustrous-elicitation>`. */
export type LustrousElicitationSelectEvent = CustomEvent<{ index: number; item: LustrousElicitationItem }>;

/** Detail of `lustrous-action` emitted by `<lustrous-elicitation>`. */
export type LustrousElicitationActionEvent = CustomEvent<{ action: "primary" }>;

/**
 * `<lustrous-elicitation>` — Suggestion prompts and choice cards with an
 * optional `headline-small` heading:
 *
 * - `single`: one tonal action button, end-aligned (fires `lustrous-action`).
 * - `binary`: two choice cards side by side.
 * - `multiple`: three cards per row (a single column on mobile, with icons
 *   inline).
 *
 * When `variant` is omitted and `.items` is non-empty, the effective layout is
 * automatically inferred (`"binary"` for 2 items, `"multiple"` otherwise);
 * when `.items` is empty, it defaults to `"single"`.
 *
 * Cards are `surface-dim` buttons (radius `xl`, padding `l`, `body-medium`)
 * with a trailing 20px icon, and fire `lustrous-select` with the chosen card's
 * index and item.
 *
 * ```ts
 * html`<lustrous-elicitation variant="binary" heading="Which tone fits best?"
 *   .items=${[{ label: "Formal" }, { label: "Friendly" }]}
 *   @lustrous-select=${(e: LustrousElicitationSelectEvent) => this.pick(e.detail.index)}></lustrous-elicitation>`;
 * ```
 *
 * @fires lustrous-select - `CustomEvent<{ index: number; item: LustrousElicitationItem }>` when a card is chosen.
 * @fires lustrous-action - `CustomEvent<{ action: "primary" }>` from the `single` button.
 * @csspart card - Each choice card.
 */
@customElement("lustrous-elicitation")
export class LustrousElicitation extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousStateLayer,
    css`
      :host {
        display: block;
        width: 100%;
        container-type: inline-size;
      }
      .heading {
        margin: 0 0 var(--lustrous-space-l);
        ${lustrousType("headline-small")}
      }
      .single {
        display: flex;
        justify-content: flex-end;
      }
      .grid {
        display: grid;
        gap: var(--lustrous-space-s);
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .grid.multiple {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .card {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--lustrous-space-s);
        padding: var(--lustrous-space-l);
        border-radius: var(--lustrous-radius-xl);
        background-color: var(--lustrous-color-surface-dim);
        color: var(--lustrous-color-on-surface);
        text-align: start;
        cursor: pointer;
      }
      .label {
        width: 100%;
        flex-grow: 1;
        ${lustrousTextWrap}
        ${lustrousType("body-medium")}
      }
      .icon {
        display: inline-flex;
        flex-shrink: 0;
        align-self: flex-start;
      }
      @media (forced-colors: active) {
        .card {
          border: 1px solid ButtonBorder;
        }
        .card:hover,
        .card:focus-visible {
          border-color: Highlight;
        }
      }
    `,
    toCss(`@container (max-width: 360px) {
      .grid,
      .grid.multiple { grid-template-columns: minmax(0, 1fr); }
      .grid .card,
      .grid.multiple .card { flex-direction: row; align-items: center; gap: var(--lustrous-space-l); }
      .grid .label,
      .grid.multiple .label { width: auto; }
      .grid .icon,
      .grid.multiple .icon { align-self: center; }
    }
    @media ${breakpoints.mobile} {
      .grid,
      .grid.multiple { grid-template-columns: minmax(0, 1fr); }
      .grid .card,
      .grid.multiple .card { flex-direction: row; align-items: center; gap: var(--lustrous-space-l); }
      .grid .label,
      .grid.multiple .label { width: auto; }
      .grid .icon,
      .grid.multiple .icon { align-self: center; }
    }`),
  ];

  /**
   * Layout mode: `"single"`, `"binary"`, or `"multiple"`.
   * When omitted, infers `"binary"` (2 items) or `"multiple"` (1 or 3+ items) if `.items` is populated,
   * and falls back to `"single"` when `.items` is empty.
   */
  @property({ reflect: true }) variant?: LustrousElicitationVariant;
  /** Prompt question or statement (rendered as `<h2>`–`<h6>` controlled by `heading-level`). */
  @property() heading = "";
  /** Semantic heading level (`2`–`6`) for `heading`. @default 3 */
  @property({ type: Number, attribute: "heading-level" }) headingLevel: LustrousElicitationHeadingLevel = 3;
  /** Choice cards for `binary` and `multiple` (property only). */
  @property({ attribute: false }) items: LustrousElicitationItem[] = [];
  /** `single` button visible label. */
  @property({ attribute: "button-text" }) buttonText = "";
  /** Explicit accessible `aria-label` for the `single` button (especially when `button-text` is empty). */
  @property({ attribute: "button-aria-label" }) buttonAriaLabel = "";
  /** `single` button icon. @default "arrowForward" */
  @property({ attribute: "button-icon" }) buttonIcon: LustrousIconName = "arrowForward";
  /** Default card icon. @default "arrowForward" */
  @property({ attribute: "item-icon" }) itemIcon: LustrousIconName = "arrowForward";

  private warnedSingleWithItems = false;
  private warnedUnlabeledSingleButton = false;

  private get effectiveVariant(): LustrousElicitationVariant {
    if (this.variant) return this.variant;
    if (this.items.length > 0) return this.items.length === 2 ? "binary" : "multiple";
    return "single";
  }

  private get resolvedSingleButtonAriaLabel(): string | undefined {
    const explicit = this.buttonAriaLabel.trim();
    if (explicit) return explicit;
    if (this.buttonText.trim()) return undefined;
    return this.heading.trim() || getLustrousLabels().continue;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (isServer) return;
    if (this.variant === "single" && this.items.length > 0 && !this.warnedSingleWithItems) {
      this.warnedSingleWithItems = true;
      console.warn(
        '<lustrous-elicitation>: variant="single" ignores .items; omit variant or set variant="binary" or "multiple" to render choice cards.',
        this,
      );
    }
    if (
      this.variant === "single" &&
      !this.buttonText.trim() &&
      !this.buttonAriaLabel.trim() &&
      !this.warnedUnlabeledSingleButton
    ) {
      this.warnedUnlabeledSingleButton = true;
      console.warn(
        '<lustrous-elicitation>: variant="single" has empty button-text and no button-aria-label; falling back to an accessible label. Provide button-text or button-aria-label.',
        this,
      );
    }
  }

  private choose(index: number): void {
    this.dispatchEvent(
      new CustomEvent("lustrous-select", {
        detail: { index, item: this.items[index] },
        bubbles: false,
        composed: false,
      }),
    );
  }

  private handlePrimaryAction(): void {
    this.dispatchEvent(
      new CustomEvent("lustrous-action", {
        detail: { action: "primary" },
        bubbles: false,
        composed: false,
      }),
    );
  }

  private renderHeading(): TemplateResult | typeof nothing {
    if (!this.heading) return nothing;
    const headingDir = resolveDirection(estimateProseDirection(this.heading));
    const content = renderIsolatedTechnicalTokens(this.heading, headingDir);
    const level = Math.min(6, Math.max(2, Math.trunc(Number(this.headingLevel) || 3)));
    switch (level) {
      case 2:
        return html`<h2 class="heading" dir=${headingDir}>${content}</h2>`;
      case 4:
        return html`<h4 class="heading" dir=${headingDir}>${content}</h4>`;
      case 5:
        return html`<h5 class="heading" dir=${headingDir}>${content}</h5>`;
      case 6:
        return html`<h6 class="heading" dir=${headingDir}>${content}</h6>`;
      default:
        return html`<h3 class="heading" dir=${headingDir}>${content}</h3>`;
    }
  }

  protected override render() {
    const mode = this.effectiveVariant;
    return html`${this.renderHeading()}
    ${mode === "single"
      ? html`<div class="single">
          <lustrous-button
            variant="tonal"
            icon=${this.buttonIcon || nothing}
            aria-label=${this.resolvedSingleButtonAriaLabel ?? nothing}
            @click=${this.handlePrimaryAction}
          >
            ${this.buttonText}
          </lustrous-button>
        </div>`
      : html`<div class=${mode === "multiple" ? "grid multiple" : "grid"}>
          ${this.items.map((item, i) => {
            const labelDir = resolveDirection(estimateProseDirection(item.label));
            return html`<button part="card" class="card state-layer focus-ring" type="button" @click=${() => this.choose(i)}>
              <span class="label" dir=${labelDir}>${renderIsolatedTechnicalTokens(item.label, labelDir)}</span>
              <span class="icon" aria-hidden="true">${renderIcon(item.icon ?? this.itemIcon, "s")}</span>
            </button>`;
          })}
        </div>`}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-elicitation": LustrousElicitation;
  }
}
