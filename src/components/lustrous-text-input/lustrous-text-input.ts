import { css, html, isServer, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { FORM_ARIA_OBSERVED_ATTRIBUTES, FormAriaController, formAriaStyles } from "../../internal/form-aria.js";
import { formFieldChromeStyles } from "../../internal/form-field-chrome.js";
import { observeResize } from "../../internal/resize-observer.js";
import { attrRules } from "../../internal/style-gen.js";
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
import { radius, type LustrousRadiusToken } from "../../theme/tokens.js";
import { check } from "../../icons/check.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ check });
import "../lustrous-spinner/lustrous-spinner.js";

export type LustrousTextInputSize = "m" | "s";
export type LustrousValidationState = "default" | "validating" | "success" | "error";

let uid = 0;

const pendingOverflow = new Set<LustrousTextInput>();
let overflowBatchPromise: Promise<void> | null = null;
let resolveOverflowBatch: (() => void) | null = null;

/** Batches post-render overflow scrim reads across all text inputs updated in the same microtask turn. */
export function scheduleTextInputOverflowBatch(el: LustrousTextInput): Promise<void> {
  pendingOverflow.add(el);
  if (!overflowBatchPromise) {
    overflowBatchPromise = new Promise<void>((resolve) => {
      resolveOverflowBatch = resolve;
    });
    queueMicrotask(flushOverflowBatch);
  }
  return overflowBatchPromise;
}

function cancelOverflowBatch(el: LustrousTextInput): void {
  pendingOverflow.delete(el);
}

function flushOverflowBatch(): void {
  const resolve = resolveOverflowBatch;
  overflowBatchPromise = null;
  resolveOverflowBatch = null;
  if (pendingOverflow.size > 0) {
    const queued = [...pendingOverflow];
    pendingOverflow.clear();
    const measured: Array<{ el: LustrousTextInput; metrics: { readonly offset: number; readonly max: number } }> = [];
    for (const el of queued) {
      if (!el.isConnected) continue;
      const metrics = el.readOverflowMetrics();
      if (metrics) measured.push({ el, metrics });
    }
    for (const { el, metrics } of measured) {
      el.applyOverflowMetrics(metrics);
    }
  }
  resolve?.();
}

/** Horizontal & vertical overflow edge-fade masks for scrollable text controls. */
const H_BOTH = "linear-gradient(to right, transparent 0, black 24px, black calc(100% - 24px), transparent 100%)";
const hMask = (dir: string, start: boolean) =>
  start
    ? `linear-gradient(to ${dir}, transparent 0, black 24px, black 100%)`
    : `linear-gradient(to ${dir}, black 0, black calc(100% - 24px), transparent 100%)`;
const vMask = (fade: string, side: string) =>
  `linear-gradient(to bottom, ${fade}), linear-gradient(to ${side}, black 12px, transparent 12px)`;
const V_BOTH = "transparent 0, black 18px, black calc(100% - 18px), transparent 100%";
const V_END = "black 0, black calc(100% - 18px), transparent 100%";
const V_START = "transparent 0, black 18px, black 100%";

const scrimCss = `
.control.scrim-x-both { mask-image: ${H_BOTH}; }
.control.scrim-x-end { mask-image: ${hMask("right", false)}; }
.control.scrim-x-end:dir(rtl) { mask-image: ${hMask("left", false)}; }
.control.scrim-x-start { mask-image: ${hMask("right", true)}; }
.control.scrim-x-start:dir(rtl) { mask-image: ${hMask("left", true)}; }
.control.scrim-y-both { mask-image: ${vMask(V_BOTH, "left")}; }
.control.scrim-y-both:dir(rtl) { mask-image: ${vMask(V_BOTH, "right")}; }
.control.scrim-y-end { mask-image: ${vMask(V_END, "left")}; }
.control.scrim-y-end:dir(rtl) { mask-image: ${vMask(V_END, "right")}; }
.control.scrim-y-start { mask-image: ${vMask(V_START, "left")}; }
.control.scrim-y-start:dir(rtl) { mask-image: ${vMask(V_START, "right")}; }
`;

/**
 * `<lustrous-text-input>` — Form-associated single-line outlined text field.
 *
 * - Static `label` and optional `caption` (`caption` attribute or `slot="caption"`) above the frame;
 *   unlabelled fields derive their accessible name from `aria-label`.
 * - Sizes: `m` (44px, default) and `s` (36px), default `border-radius="m"` (10px),
 *   resting `outline` border (≥ 3:1 WCAG 1.4.11 contrast) and 2px `primary` focus border.
 * - Supports `leading-icon` / `slot="leading"`, `trailing-icon` / `slot="trailing"`,
 *   `leading-text` / `trailing-text` affixes, `supporting-text`, `error`,
 *   `validation-state="validating | success | error"` (with `<lustrous-spinner size="xs">`),
 *   `character-count` + `maxlength`, overflow edge fades, native constraint validation, and form reset.
 *
 * @slot leading - Custom leading content replacing `leading-icon`.
 * @slot trailing - Trailing action (e.g. `<lustrous-icon-button size="s">`), replacing `trailing-icon` and status indicators.
 * @slot caption - Rich caption content at the end of the header row.
 * @attr {"true" | "false"} spellcheck - Forwarded to the inner control; omitted by default to preserve platform defaults.
 * @attr {"on" | "off"} autocorrect - Forwarded to the inner control (`autocorrect="off"` disables Safari/WKWebView system autocorrect).
 * @attr {"off" | "none" | "on" | "sentences" | "words" | "characters"} autocapitalize - Forwarded to the inner control; omitted by default.
 * @fires input - Native `input` event on each edit (composed).
 * @fires change - Native-style `change` event on commit (bubbles).
 * @csspart header - The label and caption row.
 * @csspart label - The `<label>` element.
 * @csspart caption - The caption container.
 * @csspart field - The outlined field frame.
 * @csspart input - The native `<input>` element.
 * @csspart leading - The leading icon/slot container.
 * @csspart trailing - The trailing icon/status container.
 * @csspart supporting - The supporting text / error / character count row.
 * @csspart counter - The character counter.
 */
@customElement("lustrous-text-input")
export class LustrousTextInput extends LustrousElement {
  static formAssociated = true;
  static override shadowRootOptions: ShadowRootInit = { ...LustrousElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    lustrousBase,
    formAriaStyles,
    formFieldChromeStyles,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      [hidden] {
        display: none !important;
      }
      .root {
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-xs);
        width: 100%;
      }

      .field {
        position: relative;
        display: flex;
        align-items: center;
        width: 100%;
        min-height: 44px;
        padding: 0 var(--lustrous-space-xs);
        border: 1px solid var(--lustrous-color-outline);
        border-radius: var(--lustrous-radius-m);
        background-color: var(--lustrous-color-surface);
        color: var(--lustrous-color-on-surface);
        cursor: text;
        transition:
          border-color 150ms cubic-bezier(0.2, 0, 0, 1),
          background-color 150ms cubic-bezier(0.2, 0, 0, 1);
      }
      .size-s .field {
        min-height: 36px;
      }
      .root:not(.focused):not(.error):not(.disabled):not(.readonly) .field:hover {
        border-color: var(--lustrous-color-on-surface);
      }
      .focused:not(.error):not(.disabled):not(.readonly) .field {
        border-color: var(--lustrous-color-primary);
        outline: 2px solid var(--lustrous-color-primary);
        outline-offset: -2px;
      }
      .focused.success:not(.error):not(.disabled):not(.readonly) .field {
        border-color: var(--lustrous-color-positive);
        outline: 2px solid var(--lustrous-color-positive);
        outline-offset: -2px;
      }
      .error:not(.disabled):not(.readonly) .field {
        border-color: var(--lustrous-color-error);
      }
      .focused.error:not(.disabled):not(.readonly) .field {
        border-color: var(--lustrous-color-error);
        outline: 2px solid var(--lustrous-color-error);
        outline-offset: -2px;
      }
      .readonly .field {
        border-color: var(--lustrous-color-outline-variant);
        background-color: var(--lustrous-color-surface-dim);
        cursor: default;
      }
      .focused.readonly:not(.disabled) .field {
        outline: 2px solid var(--lustrous-focus-ring-color);
        outline-offset: -2px;
      }
      .disabled .field {
        border-color: var(--lustrous-color-state-disabled);
        background-color: var(--lustrous-color-surface-dim);
        color: var(--lustrous-color-state-disabled-label);
        cursor: not-allowed;
      }

      .slot {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
      }
      .size-s .slot {
        width: 28px;
        height: 28px;
      }
      .muted {
        color: var(--lustrous-color-on-surface-variant);
      }
      .disabled .slot {
        color: var(--lustrous-color-state-disabled-label);
      }
      .error:not(.disabled) .slot.trailing.muted {
        color: var(--lustrous-color-error);
      }
      .slot.success {
        color: var(--lustrous-color-positive);
      }
      .disabled .slot.success {
        color: var(--lustrous-color-state-disabled-label);
      }

      .affix {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        height: 36px;
        color: var(--lustrous-color-on-surface-variant);
        white-space: nowrap;
        ${lustrousType("body-medium")}
      }
      .size-s .affix {
        height: 28px;
        ${lustrousType("body-small")}
      }
      .disabled .affix {
        color: var(--lustrous-color-state-disabled-label);
      }
      .affix.leading-text {
        padding-inline-start: var(--lustrous-space-s);
      }
      .affix.trailing-text {
        padding-inline-end: var(--lustrous-space-s);
      }
      .has-leading-icon .affix.leading-text,
      .has-trailing-slot .affix.trailing-text {
        padding-inline: 0;
      }

      .control-wrap {
        display: flex;
        flex-grow: 1;
        align-items: center;
        min-width: 0;
        height: 32px;
        padding-inline: var(--lustrous-space-s);
        ${lustrousType("body-medium")}
      }
      .size-s .control-wrap {
        height: 26px;
        ${lustrousType("body-small")}
      }
      .control {
        all: unset;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        min-width: 0;
        color: inherit;
        caret-color: var(--lustrous-color-on-surface);
      }
      .error .control {
        caret-color: var(--lustrous-color-error);
      }
      .control::placeholder {
        color: var(--lustrous-color-on-surface-variant);
        opacity: 1;
      }
      .control::-webkit-search-cancel-button {
        display: none;
      }
      .disabled .control,
      .disabled .control::placeholder {
        cursor: not-allowed;
        color: var(--lustrous-color-state-disabled-label);
      }

      @media (forced-colors: active) {
        .field,
        .readonly .field {
          border-color: ButtonBorder;
          background-color: Field;
          color: FieldText;
        }
        .root:not(.focused):not(.error):not(.disabled):not(.readonly) .field:hover,
        .focused:not(.disabled):not(.readonly) .field,
        .error:not(.disabled):not(.readonly) .field {
          border-color: Highlight;
        }
        .focused:not(.disabled):not(.readonly) .field,
        .focused.readonly:not(.disabled) .field {
          outline-color: Highlight;
        }
        .disabled .field {
          border-color: GrayText;
          color: GrayText;
        }
        .control {
          caret-color: FieldText;
        }
        .disabled .control,
        .disabled label,
        .disabled .caption {
          color: GrayText;
        }
      }
    `,
    unsafeCSS(scrimCss),
    unsafeCSS(
      attrRules(
        "border-radius",
        Object.fromEntries(Object.keys(radius).map((k) => [k, `border-radius: var(--lustrous-radius-${k});`])),
        ".field",
      ),
    ),
  ];

  @property() label = "";
  @property() caption = "";
  @property() value = "";
  @property() type: "text" | "email" | "password" | "search" | "tel" | "url" | "number" = "text";
  @property({ reflect: true }) size: LustrousTextInputSize = "m";
  @property({ reflect: true, attribute: "border-radius" }) borderRadius?: LustrousRadiusToken;
  @property() placeholder = "";
  @property({ attribute: "supporting-text" }) supportingText = "";
  @property() error: string | null = null;
  @property({ reflect: true, attribute: "validation-state" }) validationState: LustrousValidationState = "default";
  @property({ reflect: true, attribute: "leading-icon" }) leadingIcon?: LustrousIconName;
  @property({ reflect: true, attribute: "trailing-icon" }) trailingIcon?: LustrousIconName;
  @property({ attribute: "leading-text" }) leadingText = "";
  @property({ attribute: "trailing-text" }) trailingText = "";
  @property({ type: Boolean, attribute: "character-count" }) characterCount = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, reflect: true }) required = false;
  @property({ type: Boolean, reflect: true }) readonly = false;
  @property({ reflect: true }) name?: string;
  @property({ type: Number }) maxlength?: number;
  @property({ type: Number }) minlength?: number;
  @property() pattern?: string;
  @property() autocomplete?: string;
  @property() inputmode?: string;

  protected spellcheckAttr?: LustrousSpellcheckAttr;
  protected autocorrectAttr?: LustrousAutocorrectAttr;
  protected autocapitalizeAttr?: string;

  /** Forwarded to the inner `<input>` / `<textarea>` (`spellcheck="false"` disables spellchecking). */
  override get spellcheck(): boolean {
    return this.spellcheckAttr !== undefined ? this.spellcheckAttr === "true" : true;
  }
  override set spellcheck(value: boolean) {
    const prev = this.spellcheckAttr;
    this.spellcheckAttr = normalizeSpellcheckAttr(value);
    if (this.spellcheckAttr !== prev) this.requestUpdate("spellcheck", prev);
  }

  /** Forwarded to the inner `<input>` / `<textarea>` (`autocorrect="off"` or `.autocorrect=${false}` disables system autocorrect). */
  override get autocorrect(): boolean {
    return this.autocorrectAttr !== undefined ? this.autocorrectAttr === "on" : true;
  }
  override set autocorrect(value: boolean) {
    const prev = this.autocorrectAttr;
    this.autocorrectAttr = normalizeAutocorrectAttr(value);
    if (this.autocorrectAttr !== prev) this.requestUpdate("autocorrect", prev);
  }

  /** Forwarded to the inner `<input>` / `<textarea>` (`"off" | "none" | "on" | "sentences" | "words" | "characters"`). */
  override get autocapitalize(): string {
    return this.autocapitalizeAttr ?? "";
  }
  override set autocapitalize(value: string) {
    const prev = this.autocapitalizeAttr;
    this.autocapitalizeAttr = normalizeAutocapitalizeAttr(value);
    if (this.autocapitalizeAttr !== prev) this.requestUpdate("autocapitalize", prev);
  }

  @state() protected focused = false;
  @state() private hasTrailingSlot = false;
  @state() private hasLeadingSlot = false;
  @state() private hasCaptionSlot = false;
  @state() private formDisabled = false;
  @state() private scrim: "" | "start" | "end" | "both" = "";
  @state() private counterAnnouncement = "";

  @query(".control") protected input!: HTMLInputElement | HTMLTextAreaElement;

  private readonly internals: ElementInternals | undefined =
    typeof this.attachInternals === "function" ? this.attachInternals() : undefined;
  protected readonly uid = `lustrous-ti-${++uid}`;
  protected readonly formAria = new FormAriaController(this, `${this.uid}-host-desc`);
  private unobserveScrim?: () => void;
  private scrollRaf = 0;
  private suppressScrimResize = false;
  private suppressResetRaf = 0;
  private counterTimer?: ReturnType<typeof setTimeout>;
  private lastCounterThreshold = -1;
  protected pendingOverflowMetrics?: { readonly offset: number; readonly max: number };
  protected pendingLayoutPromise?: Promise<void>;

  static override get observedAttributes(): string[] {
    return [
      ...super.observedAttributes,
      "aria-label",
      "dir",
      ...TEXT_EDITING_OBSERVED_ATTRIBUTES,
      ...FORM_ARIA_OBSERVED_ATTRIBUTES,
    ];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === "aria-label" || name === "dir") this.requestUpdate();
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

  protected get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  protected get errorMessage(): string {
    return this.error && this.error !== "true" && this.error !== "false" ? this.error : "";
  }

  protected get isError(): boolean {
    return (this.error !== null && this.error !== "false") || this.validationState === "error";
  }

  protected get scrimAxis(): "x" | "y" {
    return "x";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.hasTrailingSlot = !!this.querySelector(":scope > [slot=trailing]");
    this.hasLeadingSlot = !!this.querySelector(":scope > [slot=leading]");
    this.hasCaptionSlot = !!this.querySelector(":scope > [slot=caption]");
    if (this.input && !this.unobserveScrim) {
      this.attachScrimObserver();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    cancelOverflowBatch(this);
    this.unobserveScrim?.();
    this.unobserveScrim = undefined;
    if (this.scrollRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.scrollRaf);
    }
    this.scrollRaf = 0;
    if (this.suppressResetRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.suppressResetRaf);
    }
    this.suppressResetRaf = 0;
    this.suppressScrimResize = false;
    clearTimeout(this.counterTimer);
    this.counterTimer = undefined;
  }

  private attachScrimObserver(): void {
    if (!this.input) return;
    this.unobserveScrim?.();
    this.unobserveScrim = observeResize(this.input, () => {
      if (this.suppressScrimResize) {
        this.suppressScrimResize = false;
        if (this.suppressResetRaf && typeof cancelAnimationFrame === "function") {
          cancelAnimationFrame(this.suppressResetRaf);
        }
        this.suppressResetRaf = 0;
        return;
      }
      this.updateOverflow();
    });
  }

  protected suppressNextScrimResize(): void {
    this.suppressScrimResize = true;
    if (this.suppressResetRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.suppressResetRaf);
    }
    if (typeof requestAnimationFrame === "function") {
      this.suppressResetRaf = requestAnimationFrame(() => {
        this.suppressResetRaf = 0;
        this.suppressScrimResize = false;
      });
    } else {
      this.suppressResetRaf = 0;
      this.suppressScrimResize = false;
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (this.input) {
      this.attachScrimObserver();
    }
  }

  protected onScroll(): void {
    if (typeof requestAnimationFrame !== "function") {
      this.updateOverflow();
      return;
    }
    if (this.scrollRaf) return;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = 0;
      this.updateOverflow();
    });
  }

  /** @internal Phase 1 read helper for batched overflow measurement. */
  readOverflowMetrics(): { readonly offset: number; readonly max: number } | null {
    const pending = this.pendingOverflowMetrics;
    this.pendingOverflowMetrics = undefined;
    if (pending) return pending;
    const el = this.input;
    if (!el) return null;
    const y = this.scrimAxis === "y";
    // Empty inputs cannot overflow (and empty textareas cannot scroll vertically) — skip layout read.
    if (!this.value && (y || !this.placeholder)) {
      return { offset: 0, max: 0 };
    }
    const offset = y ? el.scrollTop : Math.abs(el.scrollLeft);
    const max = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    return { offset, max };
  }

  /** @internal Phase 2 write helper for batched overflow measurement. */
  applyOverflowMetrics(metrics: { readonly offset: number; readonly max: number }): void {
    this.updateOverflow(metrics);
  }

  protected updateOverflow(metrics?: { readonly offset: number; readonly max: number }): void {
    if (this.scrollRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.scrollRaf);
      this.scrollRaf = 0;
    }
    const resolved = metrics ?? this.readOverflowMetrics();
    if (!resolved) return;
    const { offset, max } = resolved;
    const start = max > 1 && offset > 1;
    const end = max > 1 && max - offset > 1;
    const next = start && end ? "both" : start ? "start" : end ? "end" : "";
    if (next !== this.scrim) this.scrim = next;
  }

  protected get scrimClass(): string {
    return this.scrim ? `scrim-${this.scrimAxis}-${this.scrim}` : "";
  }

  protected onInput(): void {
    this.value = this.input.value;
  }

  protected onChange(): void {
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }

  protected onFocus(): void {
    this.focused = true;
  }

  protected onBlur(): void {
    this.focused = false;
    if (this.scrimAxis === "x" && this.input) this.input.scrollLeft = 0;
    this.updateOverflow();
  }

  private onFieldClick(e: MouseEvent): void {
    if (this.isDisabled || !this.input) return;
    for (const n of e.composedPath()) {
      if (n === this.input || n === e.currentTarget) break;
      if (
        n instanceof Element &&
        n.matches('button, a, [role="button"], input, textarea, lustrous-button, lustrous-icon-button')
      ) {
        return;
      }
    }
    this.input.focus();
  }

  private syncValidity(): void {
    if (!this.internals || !this.input) return;
    this.internals.setFormValue(this.isDisabled ? null : this.value);
    const v = this.input.validity;
    if (this.isDisabled || v.valid) this.internals.setValidity({});
    else this.internals.setValidity(v, this.input.validationMessage || "Invalid value.", this.input);
  }

  protected syncLayout(_changed: PropertyValues): boolean {
    return false;
  }

  private getCounterThreshold(count: number): number {
    if (this.maxlength === undefined || this.maxlength <= 0) return 0;
    if (count > this.maxlength) return 3;
    if (count === this.maxlength) return 2;
    if (count / this.maxlength >= 0.8) return 1;
    return 0;
  }

  private formatCounterAnnouncement(count: number): string {
    if (this.maxlength !== undefined) {
      if (count > this.maxlength) {
        return `${count} of ${this.maxlength} characters, ${count - this.maxlength} over limit`;
      }
      if (count === this.maxlength) {
        return `${count} of ${this.maxlength} characters, limit reached`;
      }
      return `${count} of ${this.maxlength} characters, ${this.maxlength - count} remaining`;
    }
    return `${count} ${count === 1 ? "character" : "characters"}`;
  }

  private scheduleCounterAnnouncement(): void {
    const count = this.value.length;
    const threshold = this.getCounterThreshold(count);
    clearTimeout(this.counterTimer);
    this.counterTimer = undefined;

    if (threshold !== this.lastCounterThreshold && threshold > 0) {
      this.lastCounterThreshold = threshold;
      this.counterAnnouncement = this.formatCounterAnnouncement(count);
      return;
    }

    this.lastCounterThreshold = threshold;
    if (!isServer) {
      this.counterTimer = setTimeout(() => {
        this.counterTimer = undefined;
        this.counterAnnouncement = this.formatCounterAnnouncement(this.value.length);
      }, 500);
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!this.characterCount) {
      clearTimeout(this.counterTimer);
      this.counterTimer = undefined;
      this.lastCounterThreshold = -1;
      if (this.counterAnnouncement) this.counterAnnouncement = "";
    } else if (this.lastCounterThreshold === -1) {
      this.lastCounterThreshold = this.getCounterThreshold(this.value.length);
    } else if (changed.has("value") || changed.has("maxlength")) {
      this.scheduleCounterAnnouncement();
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.syncValidity();
    const layoutSynced = this.syncLayout(changed);
    if (!isServer && !layoutSynced && (changed.has("value") || changed.has("placeholder") || changed.has("size"))) {
      this.pendingLayoutPromise = scheduleTextInputOverflowBatch(this);
    }
  }

  protected override async getUpdateComplete(): Promise<boolean> {
    const result = await super.getUpdateComplete();
    if (this.pendingLayoutPromise) {
      const p = this.pendingLayoutPromise;
      this.pendingLayoutPromise = undefined;
      await p;
    }
    return result;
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

  get validity(): ValidityState | undefined {
    return this.internals?.validity;
  }

  get validationMessage(): string {
    return this.internals?.validationMessage ?? "";
  }

  checkValidity(): boolean {
    return this.internals?.checkValidity() ?? true;
  }

  reportValidity(): boolean {
    return this.internals?.reportValidity() ?? true;
  }

  select(): void {
    this.input?.select();
  }

  protected get controlAriaLabel(): string | undefined {
    return !this.label && this.getAttribute("aria-label") ? this.getAttribute("aria-label")! : undefined;
  }

  /** Explicit host `dir`, `"auto"` when non-empty, or omitted while empty so direction inherits in RTL contexts. */
  protected get controlDir(): string | undefined {
    return this.getAttribute("dir") || (this.value ? "auto" : undefined);
  }

  protected get hasCaption(): boolean {
    return !!this.caption || this.hasCaptionSlot;
  }

  protected describedBy(msg = this.errorMessage || this.supportingText): string | undefined {
    return this.formAria.resolveAriaDescribedBy([
      this.leadingText ? `${this.uid}-leading-text` : undefined,
      this.trailingText ? `${this.uid}-trailing-text` : undefined,
      this.hasCaption ? `${this.uid}-caption` : undefined,
      msg ? `${this.uid}-msg` : undefined,
      this.characterCount ? `${this.uid}-counter` : undefined,
    ]);
  }

  protected renderControl(msg: string): TemplateResult {
    return html`<span class="control-wrap"
      ><input
        part="input"
        class="control ${this.scrimClass}"
        id="input"
        .value=${live(this.value)}
        type=${this.type}
        dir=${this.controlDir ?? nothing}
        placeholder=${this.placeholder || nothing}
        ?disabled=${this.isDisabled}
        ?required=${this.required}
        ?readonly=${this.readonly}
        maxlength=${ifDefined(this.maxlength)}
        minlength=${ifDefined(this.minlength)}
        pattern=${ifDefined(this.pattern)}
        autocomplete=${ifDefined(this.autocomplete as AutoFill | undefined)}
        inputmode=${ifDefined(this.inputmode)}
        spellcheck=${ifDefined(this.spellcheckAttr)}
        autocorrect=${ifDefined(this.autocorrectAttr)}
        autocapitalize=${ifDefined(this.autocapitalizeAttr)}
        aria-label=${this.controlAriaLabel ?? nothing}
        aria-invalid=${this.formAria.resolveAriaInvalid(this.isError) ?? nothing}
        aria-busy=${this.validationState === "validating" ? "true" : nothing}
        aria-describedby=${this.describedBy(msg) ?? nothing}
        @input=${this.onInput}
        @change=${this.onChange}
        @scroll=${this.onScroll}
        @focus=${this.onFocus}
        @blur=${this.onBlur}
    /></span>`;
  }

  protected rootClasses(): string {
    return "";
  }

  private renderTrailing(iconSize: "xs" | "s"): TemplateResult | typeof nothing {
    if (this.trailingIcon) {
      return html`<span part="trailing" class="slot trailing muted" aria-hidden="true">${renderIcon(this.trailingIcon, iconSize)}</span>`;
    }
    if (this.validationState === "validating") {
      return html`<span part="trailing" class="slot trailing muted" aria-hidden="true"
        ><lustrous-spinner size="xs" ?muted=${this.isDisabled}></lustrous-spinner
      ></span>`;
    }
    if (this.validationState === "success" && !this.isError) {
      return html`<span part="trailing" class="slot trailing success" aria-hidden="true">${renderIcon("check", iconSize)}</span>`;
    }
    return nothing;
  }

  protected override render() {
    const iconSize = this.size === "s" ? "xs" : "s";
    const msg = this.errorMessage || this.supportingText;
    const count = this.characterCount ? this.value.length : undefined;
    const over = count !== undefined && this.maxlength !== undefined && count > this.maxlength;
    const hasCaption = this.hasCaption;
    const trailingStatus = this.hasTrailingSlot ? nothing : this.renderTrailing(iconSize);
    const hasLeadingIcon = this.hasLeadingSlot || !!this.leadingIcon;
    const hasTrailing = this.hasTrailingSlot || trailingStatus !== nothing;
    const root = [
      "root",
      `size-${this.size}`,
      this.focused ? "focused" : "",
      this.isError ? "error" : "",
      this.validationState === "success" ? "success" : "",
      this.isDisabled ? "disabled" : "",
      this.readonly ? "readonly" : "",
      hasLeadingIcon ? "has-leading-icon" : "",
      hasLeadingIcon || this.leadingText ? "has-leading" : "",
      hasTrailing ? "has-trailing-slot" : "",
      hasTrailing || this.trailingText ? "has-trailing" : "",
      this.rootClasses(),
    ].join(" ");

    return html`<div class=${root}>
      <div part="header" class="header" ?hidden=${!this.label && !hasCaption}>
        ${this.label
          ? html`<label part="label" for="input"
              >${this.label}${this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing}</label
            >`
          : html`<span></span>`}
        <span part="caption" id="${this.uid}-caption" class="caption" ?hidden=${!hasCaption}
          ><slot
            name="caption"
            @slotchange=${(e: Event) => (this.hasCaptionSlot = (e.target as HTMLSlotElement).assignedElements().length > 0)}
            >${this.caption}</slot
          ></span
        >
      </div>
      <div part="field" class="field" @click=${this.onFieldClick}>
        <span
          part="leading"
          class="slot leading ${this.hasLeadingSlot ? "" : "muted"}"
          ?hidden=${!hasLeadingIcon}
          aria-hidden=${this.hasLeadingSlot ? nothing : "true"}
          ><slot
            name="leading"
            @slotchange=${(e: Event) => (this.hasLeadingSlot = (e.target as HTMLSlotElement).assignedElements().length > 0)}
            >${this.leadingIcon ? renderIcon(this.leadingIcon, iconSize) : nothing}</slot
          ></span
        >
        ${this.leadingText ? html`<span id="${this.uid}-leading-text" class="affix leading-text">${this.leadingText}</span>` : nothing}
        ${this.renderControl(msg)}
        ${this.trailingText ? html`<span id="${this.uid}-trailing-text" class="affix trailing-text">${this.trailingText}</span>` : nothing}
        ${trailingStatus}
        <span class="slot trailing action" ?hidden=${!this.hasTrailingSlot}
          ><slot
            name="trailing"
            @slotchange=${(e: Event) => (this.hasTrailingSlot = (e.target as HTMLSlotElement).assignedElements().length > 0)}
          ></slot
        ></span>
      </div>
      ${msg || count !== undefined
        ? html`<div part="supporting" class="supporting">
            ${msg
              ? html`<span
                  id="${this.uid}-msg"
                  class="message ${this.errorMessage ? "is-error" : ""}"
                  role=${this.errorMessage ? "alert" : nothing}
                  >${msg}</span
                >`
              : html`<span></span>`}
            ${count !== undefined
              ? html`<span part="counter" id="${this.uid}-counter" class="counter ${over ? "over" : ""}"
                  >${this.maxlength !== undefined ? `${count}/${this.maxlength}` : count}</span
                >`
              : nothing}
          </div>`
        : nothing}
      ${this.characterCount
        ? html`<span class="sr-only" role="status" aria-live="polite" aria-atomic="true">${this.counterAnnouncement}</span>`
        : nothing}
      ${this.formAria.renderMirroredDescription()}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-text-input": LustrousTextInput;
  }
}
