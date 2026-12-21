import { css, html, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { estimateProseDirection, renderIsolatedTechnicalTokens, resolveDirection } from "../../internal/bidi.js";
import { toCss } from "../../internal/style-gen.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousFocusRing, lustrousStateLayer, lustrousType } from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import "../lustrous-button/lustrous-button.js";
import { arrowForward } from "../../icons/arrowForward.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ arrowForward });

export type LustrousElicitationVariant = "single" | "binary" | "multiple";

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
      }
      h3 {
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
      :host([variant="multiple"]) .grid {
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
        overflow-wrap: break-word;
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
    toCss(`@media ${breakpoints.mobile} {
      :host([variant="multiple"]) .grid { grid-template-columns: minmax(0, 1fr); }
      :host([variant="multiple"]) .card { flex-direction: row; align-items: center; gap: var(--lustrous-space-l); }
      :host([variant="multiple"]) .label { width: auto; }
      :host([variant="multiple"]) .icon { align-self: center; }
    }`),
  ];

  @property({ reflect: true }) variant: LustrousElicitationVariant = "single";
  /** Prompt question or statement (rendered as an `<h3>`). */
  @property() heading = "";
  /** Choice cards for `binary` and `multiple` (property only). */
  @property({ attribute: false }) items: LustrousElicitationItem[] = [];
  /** `single` button label. */
  @property({ attribute: "button-text" }) buttonText = "";
  /** `single` button icon. @default "arrowForward" */
  @property({ attribute: "button-icon" }) buttonIcon: LustrousIconName = "arrowForward";
  /** Default card icon. @default "arrowForward" */
  @property({ attribute: "item-icon" }) itemIcon: LustrousIconName = "arrowForward";

  private choose(index: number): void {
    this.dispatchEvent(
      new CustomEvent("lustrous-select", {
        detail: { index, item: this.items[index] },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handlePrimaryAction(): void {
    this.dispatchEvent(
      new CustomEvent("lustrous-action", {
        detail: { action: "primary" },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected override render() {
    const headingDir = this.heading ? resolveDirection(estimateProseDirection(this.heading)) : undefined;
    return html`${this.heading && headingDir
      ? html`<h3 dir=${headingDir}>${renderIsolatedTechnicalTokens(this.heading, headingDir)}</h3>`
      : nothing}
    ${this.variant === "single"
      ? html`<div class="single">
          <lustrous-button variant="tonal" icon=${this.buttonIcon || nothing} @click=${this.handlePrimaryAction}>
            ${this.buttonText}
          </lustrous-button>
        </div>`
      : html`<div class="grid">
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
