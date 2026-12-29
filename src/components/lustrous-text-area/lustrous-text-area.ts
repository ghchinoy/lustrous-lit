import { css, html, isServer, nothing, type PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { live } from "lit/directives/live.js";
import { observeResize } from "../../internal/resize-observer.js";
import { lustrousType } from "../../theme/theme.js";
import { LustrousTextInput, scheduleTextInputOverflowBatch } from "../lustrous-text-input/lustrous-text-input.js";

const pendingAutoGrowRaf = new Set<LustrousTextArea>();
let autoGrowBatchRaf = 0;

const pendingAutoGrowMicro = new Map<LustrousTextArea, boolean>();
let autoGrowMicroPromise: Promise<void> | null = null;
let resolveAutoGrowMicro: (() => void) | null = null;

function scheduleAutoGrowBatch(el: LustrousTextArea): void {
  pendingAutoGrowRaf.add(el);
  if (autoGrowBatchRaf || typeof requestAnimationFrame !== "function") return;
  autoGrowBatchRaf = requestAnimationFrame(() => {
    autoGrowBatchRaf = 0;
    const queued = [...pendingAutoGrowRaf].map((item) => [item, false] as const);
    pendingAutoGrowRaf.clear();
    flushAutoGrowQueue(queued);
  });
}

function scheduleAutoGrowMicrotask(el: LustrousTextArea, valueOnly: boolean): Promise<void> {
  const prev = pendingAutoGrowMicro.get(el);
  // If any update in this batch changed layout props (valueOnly=false), preserve full recalc.
  pendingAutoGrowMicro.set(el, prev === undefined ? valueOnly : prev && valueOnly);
  if (!autoGrowMicroPromise) {
    autoGrowMicroPromise = new Promise<void>((resolve) => {
      resolveAutoGrowMicro = resolve;
    });
    queueMicrotask(() => {
      const resolve = resolveAutoGrowMicro;
      autoGrowMicroPromise = null;
      resolveAutoGrowMicro = null;
      const queued = [...pendingAutoGrowMicro.entries()];
      pendingAutoGrowMicro.clear();
      flushAutoGrowQueue(queued);
      resolve?.();
    });
  }
  return autoGrowMicroPromise;
}

function cancelAutoGrowBatch(el: LustrousTextArea): void {
  pendingAutoGrowRaf.delete(el);
  pendingAutoGrowMicro.delete(el);
  if (pendingAutoGrowRaf.size === 0 && autoGrowBatchRaf && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(autoGrowBatchRaf);
    autoGrowBatchRaf = 0;
  }
}

interface AutoGrowBatchItem {
  readonly el: LustrousTextArea;
  readonly ta: HTMLTextAreaElement;
  readonly prevScroll: number;
  readonly prevHeight: string;
  readonly min: number;
  readonly max: number;
  readonly isEmpty: boolean;
  readonly skipCollapse: boolean;
  scrollHeight: number;
  target: number;
  overflows: boolean;
}

function flushAutoGrowQueue(queued: ReadonlyArray<readonly [LustrousTextArea, boolean]>): void {
  if (queued.length === 0) return;

  // Phase 1: Read scrollTop & compute bounds for all queued instances before any style write
  const items: AutoGrowBatchItem[] = [];
  for (const [el, valueOnly] of queued) {
    if (!el.isConnected || !el.autoGrow) continue;
    const item = el.prepareAutoGrowRead(valueOnly);
    if (item) items.push(item);
  }
  if (items.length === 0) return;

  // Phase 2: Collapse only non-empty textareas that cannot skip collapse so Phase 3 shares one layout pass
  for (const item of items) {
    if (!item.isEmpty && !item.skipCollapse) {
      item.ta.style.setProperty("height", "0px");
    }
  }

  // Phase 3: Read scrollHeight for all non-empty textareas in one batch (empty textareas deterministically use min)
  for (const item of items) {
    item.scrollHeight = item.isEmpty ? item.min : item.ta.scrollHeight;
  }

  // Phase 4: Write final height, overflow-y, and zero-read scrim metrics
  for (const item of items) {
    const target = Math.min(Math.max(item.scrollHeight, item.min), item.max);
    const overflows = !item.isEmpty && item.scrollHeight > item.max;
    item.target = target;
    item.overflows = overflows;
    const targetCss = `${target}px`;
    if (item.ta.style.height !== targetCss) {
      item.ta.style.setProperty("height", targetCss);
    }
    const nextOverflow = overflows ? "auto" : "hidden";
    if (item.ta.style.overflowY !== nextOverflow) {
      item.ta.style.setProperty("overflow-y", nextOverflow);
    }
    item.el.finishAutoGrowWrite(item);
  }

  // Phase 5: Restore scrollTop only for overflowing textareas with non-zero scroll
  for (const item of items) {
    if (item.overflows && item.prevScroll > 0) {
      item.ta.scrollTop = item.prevScroll;
    }
  }
}

/**
 * `<lustrous-text-area>` — Form-associated multi-line outlined textarea extending `LustrousTextInput`.
 *
 * Inherits `label`, `caption`, `value`, `size`, `border-radius`, `placeholder`, `supporting-text`,
 * `error`, `validation-state`, `leading-icon` / `slot="leading"`, `trailing-icon` / `slot="trailing"`,
 * `leading-text` / `trailing-text`, `character-count`, `maxlength` / `minlength`, `required`,
 * `disabled`, `readonly`, `name`, `autocomplete`, `inputmode`, `spellcheck`, `autocorrect`,
 * `autocapitalize`, vertical overflow edge fades, and form reset, plus:
 * - `rows` (default `4`), `min-rows`, `max-rows`
 * - `auto-grow` (default `true`): expands between `min-rows` and `max-rows` as the user types
 * - `resize` (`"none" | "vertical" | "horizontal" | "both"`): resize handle when `auto-grow="false"`
 *
 * @slot leading - Custom leading content replacing `leading-icon`.
 * @slot trailing - Trailing action replacing `trailing-icon` and status indicators.
 * @slot caption - Rich caption content at the end of the header row.
 * @fires input - Native `input` event on each edit (composed).
 * @fires change - Native-style `change` event on commit (bubbles).
 */
@customElement("lustrous-text-area")
export class LustrousTextArea extends LustrousTextInput {
  static override styles = [
    ...LustrousTextInput.styles,
    css`
      .multiline .field {
        align-items: stretch;
        min-height: 0;
        padding: 0;
        overflow: hidden;
      }
      .multiline .slot.leading {
        margin-block: var(--lustrous-space-xs);
        margin-inline: var(--lustrous-space-xs) 0;
      }
      .multiline .slot.trailing {
        margin-block: var(--lustrous-space-xs);
        margin-inline: 0 var(--lustrous-space-xs);
      }
      .multiline .affix {
        margin-block: var(--lustrous-space-xs);
      }
      .multiline .affix.leading-text {
        padding-inline-start: var(--lustrous-space-m);
      }
      .multiline .affix.trailing-text {
        padding-inline-end: var(--lustrous-space-m);
      }
      .multiline.has-leading-icon .affix.leading-text,
      .multiline.has-trailing-slot .affix.trailing-text {
        padding-inline: 0;
      }
      textarea.control {
        display: block;
        flex-grow: 1;
        width: 100%;
        height: auto;
        min-height: 42px;
        padding: var(--lustrous-space-m);
        resize: none;
        overflow-y: auto;
        white-space: pre-wrap;
        scrollbar-width: thin;
        scrollbar-color: var(--lustrous-color-outline-variant) transparent;
        ${lustrousType("body-medium")}
      }
      .size-s textarea.control {
        min-height: 34px;
        ${lustrousType("body-small")}
      }
      .has-leading textarea.control {
        padding-inline-start: var(--lustrous-space-s);
      }
      .has-trailing textarea.control {
        padding-inline-end: var(--lustrous-space-s);
      }
      textarea.control::-webkit-scrollbar {
        width: 12px;
      }
      textarea.control::-webkit-scrollbar-button {
        display: none;
        width: 0;
        height: 0;
      }
      textarea.control::-webkit-scrollbar-thumb {
        border: 4px solid transparent;
        border-radius: var(--lustrous-radius-full);
        background-clip: padding-box;
        background-color: var(--lustrous-color-outline-variant);
      }
      textarea.control::-webkit-scrollbar-track {
        margin-block: var(--lustrous-space-s);
        background-color: transparent;
      }
      .resize-vertical textarea.control {
        resize: vertical;
      }
      .resize-horizontal textarea.control {
        resize: horizontal;
      }
      .resize-both textarea.control {
        resize: both;
      }
    `,
  ];

  /** Visible line count when resting. @default 4 */
  @property({ type: Number }) rows = 4;
  /** Minimum line count when `auto-grow` is enabled. @default rows */
  @property({ type: Number, attribute: "min-rows" }) minRows?: number;
  /** Maximum line count when `auto-grow` is enabled; scrolls beyond this height. */
  @property({ type: Number, attribute: "max-rows" }) maxRows?: number;
  /** Automatically grow and shrink with content (`auto-grow="false"` to disable). @default true */
  @property({
    attribute: "auto-grow",
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  autoGrow = true;
  /** CSS resize handle when `auto-grow` is disabled. @default "none" */
  @property() resize: "none" | "vertical" | "horizontal" | "both" = "none";

  private unobserveHost?: () => void;
  private lastWidth = 0;
  private lastTargetHeight?: number;
  private lastMeasuredValue?: string;

  protected override rootClasses(): string {
    return `multiline ${!this.autoGrow && this.resize !== "none" ? `resize-${this.resize}` : ""}`;
  }

  protected override get scrimAxis(): "x" | "y" {
    return "y";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.unobserveHost) {
      this.unobserveHost = observeResize(this, (entry) => {
        const width = entry.contentRect.width;
        if (width === this.lastWidth) return;
        this.lastWidth = width;
        if (!this.autoGrow || typeof requestAnimationFrame !== "function") return;
        scheduleAutoGrowBatch(this);
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unobserveHost?.();
    this.unobserveHost = undefined;
    cancelAutoGrowBatch(this);
  }

  protected override syncLayout(changed: PropertyValues): boolean {
    if (isServer) return false;
    const layoutChanged =
      changed.has("rows") ||
      changed.has("minRows") ||
      changed.has("maxRows") ||
      changed.has("autoGrow") ||
      changed.has("size");
    if (layoutChanged && !this.autoGrow) {
      this.clearAutoGrowStyles();
      this.pendingLayoutPromise = scheduleTextInputOverflowBatch(this);
      return true;
    }
    if (this.autoGrow && (layoutChanged || changed.has("value"))) {
      this.pendingLayoutPromise = scheduleAutoGrowMicrotask(this, !layoutChanged);
      return true;
    }
    return false;
  }

  private getHeightBounds(): { readonly min: number; readonly max: number } {
    const lineHeight = this.size === "s" ? 18 : 22;
    const padding = 24;
    const min = (this.minRows ?? this.rows) * lineHeight + padding;
    const max = this.maxRows !== undefined ? this.maxRows * lineHeight + padding : Infinity;
    return { min, max };
  }

  private clearAutoGrowStyles(): void {
    const ta = this.input as HTMLTextAreaElement | undefined;
    if (!ta?.style) return;
    const prevHeight = ta.style.height;
    this.lastTargetHeight = undefined;
    this.lastMeasuredValue = undefined;
    this.pendingOverflowMetrics = undefined;
    ta.style.removeProperty("height");
    ta.style.removeProperty("overflow-y");
    if (ta.style.height !== prevHeight) this.suppressNextScrimResize();
  }

  /** @internal Phase 1 helper for `flushAutoGrowQueue()`. */
  prepareAutoGrowRead(valueOnly = false): AutoGrowBatchItem | null {
    const ta = this.input as HTMLTextAreaElement | undefined;
    if (!ta?.style) return null;
    const { min, max } = this.getHeightBounds();
    const isEmpty = this.value.length === 0;
    const prevValue = this.lastMeasuredValue;
    const isAppend = prevValue !== undefined && this.value.startsWith(prevValue);
    const atMinHeight = this.lastTargetHeight !== undefined && this.lastTargetHeight <= min;
    const skipCollapse = valueOnly && this.lastTargetHeight !== undefined && (isAppend || atMinHeight);
    return {
      el: this,
      ta,
      prevScroll: isEmpty ? 0 : ta.scrollTop,
      prevHeight: ta.style.height,
      min,
      max,
      isEmpty,
      skipCollapse,
      scrollHeight: 0,
      target: min,
      overflows: false,
    };
  }

  /** @internal Phase 4 helper for `flushAutoGrowQueue()`. */
  finishAutoGrowWrite(item: AutoGrowBatchItem): void {
    this.lastTargetHeight = item.target;
    this.lastMeasuredValue = this.value;
    if (item.ta.style.height !== item.prevHeight) {
      this.suppressNextScrimResize();
    }
    const maxScroll = item.overflows ? Math.max(0, item.scrollHeight - item.target) : 0;
    const offset = item.overflows ? Math.min(item.prevScroll, maxScroll) : 0;
    this.updateOverflow({ offset, max: maxScroll });
  }

  protected override renderControl(msg: string) {
    return html`<textarea
      part="input"
      class="control ${this.scrimClass}"
      id="input"
      .value=${live(this.value)}
      rows=${this.rows}
      dir=${this.controlDir ?? nothing}
      placeholder=${this.placeholder || nothing}
      ?disabled=${this.isDisabled}
      ?required=${this.required}
      ?readonly=${this.readonly}
      maxlength=${ifDefined(this.maxlength)}
      minlength=${ifDefined(this.minlength)}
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
    ></textarea>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-text-area": LustrousTextArea;
  }
}
