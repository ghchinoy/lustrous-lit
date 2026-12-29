import { css, html, nothing } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { FORM_ARIA_OBSERVED_ATTRIBUTES, FormAriaController, formAriaStyles } from "../../internal/form-aria.js";
import {
  normalizeAutocapitalizeAttr,
  normalizeAutocorrectAttr,
  normalizeSpellcheckAttr,
  TEXT_EDITING_OBSERVED_ATTRIBUTES,
  type LustrousAutocorrectAttr,
  type LustrousSpellcheckAttr,
} from "../../internal/text-editing-attrs.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousType } from "../../theme/theme.js";
import { close } from "../../icons/close.js";
import { search } from "../../icons/search.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";
import "../lustrous-icon-button/lustrous-icon-button.js";

registerCoreLustrousIcons({ close, search });

export type LustrousSearchBarVariant = "floating" | "outlined" | "transparent";
export type LustrousSearchBarSize = "m" | "s";

/** Detail of the `lustrous-search` event. */
export type LustrousSearchEvent = CustomEvent<{ value: string }>;

let uid = 0;

/**
 * `<lustrous-search-bar>` — Form-associated toolbar and page search input.
 *
 * - Leading `search` icon (decorative `aria-hidden="true"` so screen readers do not repeat "Search").
 * - Shows a clear `<lustrous-icon-button icon="close" size="s">` when `value` is non-empty.
 * - Pressing `Enter` dispatches `lustrous-search` (`{ value }`).
 * - Pressing `Escape` clears a non-empty query (keeping focus) and propagates when empty.
 *
 * @slot trailing - Optional trailing actions rendered after the clear button.
 * @attr {"true" | "false"} spellcheck - Forwarded to the inner `<input type="search">`; omitted by default.
 * @attr {"on" | "off"} autocorrect - Forwarded to the inner `<input type="search">` (`autocorrect="off"` disables Safari/WKWebView system autocorrect).
 * @attr {"off" | "none" | "on" | "sentences" | "words" | "characters"} autocapitalize - Forwarded to the inner `<input type="search">`; omitted by default.
 * @fires input - Native `input` event on each edit (composed).
 * @fires lustrous-search - `CustomEvent<{ value: string }>` when Enter is pressed (`bubbles: false, composed: false`).
 * @fires lustrous-clear - `CustomEvent<void>` when the built-in clear action runs (`bubbles: false, composed: false`).
 * @csspart surface - The outer pill container.
 * @csspart input - The native `<input type="search">`.
 * @csspart clear - The clear `<lustrous-icon-button>`.
 */
@customElement("lustrous-search-bar")
export class LustrousSearchBar extends LustrousElement {
  static formAssociated = true;
  static override shadowRootOptions: ShadowRootInit = { ...LustrousElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    lustrousBase,
    formAriaStyles,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      .surface {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-xs);
        width: 100%;
        height: 44px;
        padding-inline: var(--lustrous-space-xs);
        border-radius: var(--lustrous-radius-full);
        color: var(--lustrous-color-on-surface);
        cursor: text;
        transition:
          border-color 150ms cubic-bezier(0.2, 0, 0, 1),
          box-shadow 150ms cubic-bezier(0.2, 0, 0, 1),
          background-color 150ms cubic-bezier(0.2, 0, 0, 1);
        ${lustrousType("body-medium")}
      }
      .size-s {
        height: 36px;
        padding-inline: 0;
        ${lustrousType("body-small")}
      }
      @media (max-width: 768px) {
        .surface {
          min-height: 44px;
        }
      }
      .floating {
        border: 1px solid var(--lustrous-color-outline);
        background-color: var(--lustrous-color-surface-bright);
        box-shadow: var(--lustrous-elevation-level1);
      }
      .outlined {
        border: 1px solid var(--lustrous-color-outline);
        background-color: var(--lustrous-color-surface);
      }
      .transparent {
        border: 1px solid transparent;
        background-color: transparent;
      }
      .surface:not(.disabled):not(.transparent):hover {
        border-color: var(--lustrous-color-on-surface);
      }
      .surface:not(.disabled):has(input:focus-visible),
      .surface.focused:not(.disabled) {
        border-color: var(--lustrous-color-primary);
        outline: 2px solid var(--lustrous-color-primary);
        outline-offset: -2px;
      }
      .lead {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        color: var(--lustrous-color-on-surface-variant);
      }
      input {
        all: unset;
        box-sizing: border-box;
        flex: 1 1 auto;
        min-width: 0;
        width: 100%;
        height: 100%;
        color: inherit;
        caret-color: var(--lustrous-color-on-surface);
      }
      input::placeholder {
        color: var(--lustrous-color-on-surface-variant);
        opacity: 1;
      }
      input::-webkit-search-cancel-button {
        display: none;
      }
      .actions {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
      }
      .disabled {
        cursor: not-allowed;
        box-shadow: none;
      }
      .disabled.floating,
      .disabled.outlined {
        border-color: var(--lustrous-color-state-disabled);
        background-color: var(--lustrous-color-surface-dim);
      }
      .disabled input,
      .disabled input::placeholder,
      .disabled .lead {
        cursor: not-allowed;
        color: var(--lustrous-color-state-disabled-label);
      }
      @media (forced-colors: active) {
        .floating,
        .outlined {
          border-color: ButtonBorder;
          background-color: Field;
          color: FieldText;
        }
        .surface:not(.disabled):has(input:focus-visible),
        .surface.focused:not(.disabled) {
          border-color: Highlight;
          outline-color: Highlight;
        }
        .disabled.floating,
        .disabled.outlined,
        .disabled input,
        .disabled .lead {
          border-color: GrayText;
          color: GrayText;
        }
      }
    `,
  ];

  @property() value = "";
  @property() placeholder = "Search";
  @property({ reflect: true }) icon: LustrousIconName = "search";
  @property({ reflect: true }) variant: LustrousSearchBarVariant = "floating";
  @property({ reflect: true }) size: LustrousSearchBarSize = "m";
  @property({ attribute: "show-clear" }) showClear: "auto" | "false" = "auto";
  @property({ attribute: "clear-label" }) clearLabel = "Clear search";
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ reflect: true }) name?: string;
  @property() autocomplete?: string;
  @property() inputmode?: string;

  private spellcheckAttr?: LustrousSpellcheckAttr;
  private autocorrectAttr?: LustrousAutocorrectAttr;
  private autocapitalizeAttr?: string;

  /** Forwarded to the inner `<input type="search">` (`spellcheck="false"` disables spellchecking). */
  override get spellcheck(): boolean {
    return this.spellcheckAttr !== undefined ? this.spellcheckAttr === "true" : true;
  }
  override set spellcheck(value: boolean) {
    const prev = this.spellcheckAttr;
    this.spellcheckAttr = normalizeSpellcheckAttr(value);
    if (this.spellcheckAttr !== prev) this.requestUpdate("spellcheck", prev);
  }

  /** Forwarded to the inner `<input type="search">` (`autocorrect="off"` or `.autocorrect=${false}` disables system autocorrect). */
  override get autocorrect(): boolean {
    return this.autocorrectAttr !== undefined ? this.autocorrectAttr === "on" : true;
  }
  override set autocorrect(value: boolean) {
    const prev = this.autocorrectAttr;
    this.autocorrectAttr = normalizeAutocorrectAttr(value);
    if (this.autocorrectAttr !== prev) this.requestUpdate("autocorrect", prev);
  }

  /** Forwarded to the inner `<input type="search">` (`"off" | "none" | "on" | "sentences" | "words" | "characters"`). */
  override get autocapitalize(): string {
    return this.autocapitalizeAttr ?? "";
  }
  override set autocapitalize(value: string) {
    const prev = this.autocapitalizeAttr;
    this.autocapitalizeAttr = normalizeAutocapitalizeAttr(value);
    if (this.autocapitalizeAttr !== prev) this.requestUpdate("autocapitalize", prev);
  }

  @state() private focused = false;
  @state() private formDisabled = false;

  @query("input") private input!: HTMLInputElement;
  private readonly internals: ElementInternals | undefined =
    typeof this.attachInternals === "function" ? this.attachInternals() : undefined;
  private readonly uid = `lustrous-sb-${++uid}`;
  private readonly formAria = new FormAriaController(this, `${this.uid}-host-desc`);

  static override get observedAttributes(): string[] {
    return [
      ...super.observedAttributes,
      "aria-label",
      ...TEXT_EDITING_OBSERVED_ATTRIBUTES,
      ...FORM_ARIA_OBSERVED_ATTRIBUTES,
    ];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === "aria-label") this.requestUpdate();
    else if (name === "spellcheck") {
      this.spellcheckAttr = normalizeSpellcheckAttr(value);
      this.requestUpdate();
    } else if (name === "autocorrect") {
      this.autocorrectAttr = normalizeAutocorrectAttr(value);
      this.requestUpdate();
    } else if (name === "autocapitalize") {
      this.autocapitalizeAttr = normalizeAutocapitalizeAttr(value);
      this.requestUpdate();
    }
    this.formAria.handleAttributeChange(name);
  }

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  protected override updated(): void {
    this.internals?.setFormValue(this.value);
  }

  formResetCallback(): void {
    this.value = this.getAttribute("value") ?? "";
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === "string") this.value = state;
  }

  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  get form(): HTMLFormElement | null {
    return this.internals?.form ?? null;
  }

  private onInput(): void {
    this.value = this.input.value;
  }

  private onKeydown(e: KeyboardEvent): void {
    if (e.isComposing) return;
    if (e.key === "Enter") {
      this.dispatchEvent(
        new CustomEvent("lustrous-search", {
          detail: { value: this.value },
          bubbles: false,
          composed: false,
        }),
      );
      return;
    }
    if (e.key === "Escape" && this.value.length > 0 && !this.isDisabled) {
      e.preventDefault();
      e.stopPropagation();
      this.clear();
    }
  }

  private onSurfaceClick(e: MouseEvent): void {
    if (this.isDisabled || !this.input) return;
    for (const n of e.composedPath()) {
      if (n === this.input || n === e.currentTarget) break;
      if (n instanceof Element && n.matches('button, a, [role="button"], lustrous-button, lustrous-icon-button')) {
        return;
      }
    }
    this.input.focus();
  }

  /** Clears the current query, dispatches `input` + `lustrous-clear`, and focuses the input. */
  clear(): void {
    if (this.isDisabled) return;
    this.value = "";
    if (this.input) this.input.value = "";
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    this.dispatchEvent(new CustomEvent("lustrous-clear", { bubbles: false, composed: false }));
    this.input?.focus();
  }

  protected override render() {
    const ariaLabel = this.getAttribute("aria-label") || this.placeholder || "Search";
    const showClear = this.showClear !== "false" && this.value.length > 0 && !this.isDisabled;
    const classes = [
      "surface",
      this.variant,
      `size-${this.size}`,
      this.focused ? "focused" : "",
      this.isDisabled ? "disabled" : "",
    ].join(" ");

    return html`<div part="surface" class=${classes} @click=${this.onSurfaceClick}>
      <span class="lead" aria-hidden="true">${renderIcon(this.icon, "s")}</span>
      <input
        part="input"
        type="search"
        enterkeyhint="search"
        autocomplete=${(this.autocomplete ?? "off") as AutoFill}
        inputmode=${ifDefined(this.inputmode)}
        spellcheck=${ifDefined(this.spellcheckAttr)}
        autocorrect=${ifDefined(this.autocorrectAttr)}
        autocapitalize=${ifDefined(this.autocapitalizeAttr)}
        dir=${this.value ? "auto" : nothing}
        .value=${live(this.value)}
        placeholder=${this.placeholder}
        aria-label=${ariaLabel}
        aria-invalid=${this.formAria.resolveAriaInvalid(false) ?? nothing}
        aria-describedby=${this.formAria.resolveAriaDescribedBy([]) ?? nothing}
        ?disabled=${this.isDisabled}
        @input=${this.onInput}
        @keydown=${this.onKeydown}
        @focus=${() => (this.focused = true)}
        @blur=${() => (this.focused = false)}
      />
      <span class="actions">
        ${showClear
          ? html`<lustrous-icon-button
              part="clear"
              icon="close"
              size="s"
              variant="on-surface-variant"
              aria-label=${this.clearLabel}
              @click=${(e: Event) => {
                e.stopPropagation();
                this.clear();
              }}
            ></lustrous-icon-button>`
          : nothing}
        <slot name="trailing"></slot>
      </span>
      ${this.formAria.renderMirroredDescription()}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-search-bar": LustrousSearchBar;
  }
  interface HTMLElementEventMap {
    "lustrous-search": LustrousSearchEvent;
    "lustrous-clear": CustomEvent<void>;
  }
}
