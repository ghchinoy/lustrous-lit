import { css, html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { customElement, property, query, queryAll, state } from "lit/decorators.js";
import "../../theme/events.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import {
  lustrousBase,
  lustrousFocusRing,
  lustrousSelectionIndicator,
  lustrousStateLayer,
  lustrousType,
} from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import { chevronLeft } from "../../icons/chevronLeft.js";
import { chevronRight } from "../../icons/chevronRight.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ chevronLeft, chevronRight });

export type LustrousTabsVariant = "pill" | "underline";
export type LustrousTabsAlign = "start" | "center";
export type LustrousTabsSize = "m" | "s";

export interface LustrousTabItem {
  label: string;
  /** Stable identifier; defaults to the tab's index (`"0"`, `"1"`, …). */
  value?: string;
  /** Prevents selection while keeping the tab focusable during arrow-key navigation (`aria-disabled="true"`). */
  disabled?: boolean;
  /** Optional decorative leading icon. */
  icon?: LustrousIconName;
}

/**
 * `<lustrous-tabs>` — Accessible horizontal tab bar with optional slotted `tabpanel` content.
 *
 * Implements WAI-ARIA Tabs: single tab stop (`roving tabindex`), RTL-aware `ArrowLeft`/`ArrowRight`,
 * `Home`, and `End` keys, automatic activation for enabled tabs, and `role="tabpanel"` linked to
 * the active tab via `aria-controls` / `aria-labelledby`.
 *
 * @slot {value} - Panel content associated with the tab matching `{value}`.
 * @fires lustrous-change - `CustomEvent<{ value: string }>` when the selected tab changes.
 * @csspart list - The `role="tablist"` container.
 * @csspart tab - Each `role="tab"` button.
 * @csspart tab-selected - Applied in addition to `tab` on the active tab.
 * @csspart panel - The `role="tabpanel"` container when slotted panels are present.
 */
@customElement("lustrous-tabs")
export class LustrousTabs extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousStateLayer,
    css`
      :host {
        display: block;
        /* Neutralize legacy HTML align attribute mapping to text-align so
           align="center" does not center slotted tab-panel text. */
        text-align: inherit;
      }
      .list-wrap {
        display: flex;
        justify-content: center;
        width: 100%;
      }
      .list {
        display: flex;
        gap: var(--lustrous-space-s);
        overflow-x: auto;
        scrollbar-width: thin;
        padding-block: var(--lustrous-space-s);
        padding-inline: var(--lustrous-space-s);
        margin-block: calc(-1 * var(--lustrous-space-s));
        margin-inline: calc(-1 * var(--lustrous-space-s));
      }
      .list.centered {
        max-width: calc(100% + 2 * var(--lustrous-space-s));
      }
      .tab {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--lustrous-space-xs);
        flex-shrink: 0;
        min-height: 36px;
        min-width: 48px;
        padding-block: var(--lustrous-space-xs);
        padding-inline: var(--lustrous-space-l);
        border-radius: var(--lustrous-radius-full);
        color: var(--lustrous-color-on-surface-variant);
        cursor: pointer;
        white-space: nowrap;
        ${lustrousType("body-large")}
      }
      @media ${unsafeCSS(breakpoints.mobile)} {
        .tab {
          min-height: 44px;
        }
      }
      .tab[aria-selected="true"] {
        background-color: light-dark(var(--lustrous-color-surface-dim), var(--lustrous-color-surface-container-high));
        color: var(--lustrous-color-on-surface);
        ${lustrousSelectionIndicator}
      }
      :host([variant="underline"]) .list {
        gap: var(--lustrous-space-l);
        padding-block: var(--lustrous-space-s) 0;
        padding-inline: var(--lustrous-space-s);
        margin-block: calc(-1 * var(--lustrous-space-s)) 0;
        margin-inline: calc(-1 * var(--lustrous-space-s));
        border-bottom: 1px solid var(--lustrous-color-outline-variant);
      }
      :host([variant="underline"]) .tab {
        min-height: 40px;
        padding-block: var(--lustrous-space-xs);
        padding-inline: var(--lustrous-space-s);
        border-radius: var(--lustrous-radius-s) var(--lustrous-radius-s) 0 0;
        ${lustrousType("body-medium-emphasized")}
      }
      :host([variant="underline"]) .tab[aria-selected="true"] {
        background-color: transparent;
        color: var(--lustrous-color-primary);
        box-shadow: inset 0 -2.5px 0 0 var(--lustrous-color-primary);
      }
      .tab[aria-disabled="true"] {
        cursor: default;
        color: var(--lustrous-color-state-disabled-label);
        background-image: linear-gradient(var(--lustrous-color-state-disabled), var(--lustrous-color-state-disabled));
      }
      :host([variant="underline"]) .tab[aria-disabled="true"] {
        background-image: none;
      }
      .tab[aria-disabled="true"]::after {
        opacity: 0;
      }
      .panel:focus-visible {
        outline: 2.5px solid var(--lustrous-color-on-surface);
        outline-offset: 2px;
      }
      :host([size="s"]) .tab {
        min-height: 36px;
        padding-inline: var(--lustrous-space-m);
        ${lustrousType("body-small-emphasized")}
      }
      .bar-shell {
        position: relative;
        display: flex;
        align-items: center;
        min-width: 0;
      }
      .bar-shell > .list,
      .bar-shell > .list-wrap {
        flex: 1 1 auto;
        min-width: 0;
      }
      .scroll-btn {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: var(--lustrous-icon-button-size-s);
        height: var(--lustrous-icon-button-size-s);
        border-radius: var(--lustrous-radius-full);
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        box-shadow: var(--lustrous-elevation-level1);
        cursor: pointer;
        user-select: none;
      }
      .scroll-btn[hidden] {
        display: none;
      }
      .scroll-btn.start {
        margin-inline-end: var(--lustrous-space-xs);
      }
      .scroll-btn.end {
        margin-inline-start: var(--lustrous-space-xs);
      }
      @media (forced-colors: active) {
        .scroll-btn {
          border: 1px solid ButtonBorder;
          box-shadow: none;
        }
        .tab[aria-selected="true"] {
          border: 1px solid Highlight;
        }
        :host([variant="underline"]) .tab[aria-selected="true"] {
          border: 0;
          border-bottom: 3px solid Highlight;
          box-shadow: none;
        }
        .tab[aria-disabled="true"] {
          color: GrayText;
          background-image: none;
        }
        .panel:focus-visible {
          outline-color: Highlight;
        }
      }
    `,
  ];

  /** Ordered tab definitions (property-only). */
  @property({ attribute: false }) tabs: LustrousTabItem[] = [];
  /** Active tab value; defaults to the first enabled tab when unset. */
  @property({ reflect: true }) value?: string;
  /** Accessible name of the `tablist`. */
  @property() label = "";
  /** Visual style: `pill` (default) or `underline`. @default "pill" */
  @property({ reflect: true }) variant: LustrousTabsVariant = "pill";
  /** Horizontal alignment of the tab pills within the container (`start` or `center`). @default "start" */
  @property({ reflect: true }) align: LustrousTabsAlign = "start";
  /** Tab pill size (`"m"` default or `"s"` compact). @default "m" */
  @property({ reflect: true }) size: LustrousTabsSize = "m";
  /** Shows accessible start/end horizontal scroll buttons whenever the tab list overflows. @default false */
  @property({ type: Boolean, reflect: true, attribute: "overflow-controls" }) overflowControls = false;
  /** Accessible label for the scroll-start overflow button. */
  @property({ attribute: "scroll-left-label" }) scrollLeftLabel = "Scroll tabs left";
  /** Accessible label for the scroll-end overflow button. */
  @property({ attribute: "scroll-right-label" }) scrollRightLabel = "Scroll tabs right";

  @state() private panelSlots: ReadonlySet<string> = new Set();
  @state() private canScrollStart = false;
  @state() private canScrollEnd = false;
  @query(".list") private listEl?: HTMLDivElement;
  @queryAll("button.tab") private buttons!: NodeListOf<HTMLButtonElement>;
  private observer?: MutationObserver;
  private resizeObserver?: ResizeObserver;
  private overflowRaf: number | null = null;

  private tabValue(tab: LustrousTabItem, i: number): string {
    return tab.value ?? String(i);
  }

  private get selectedValue(): string | undefined {
    if (this.value !== undefined && this.tabs.some((t, i) => !t.disabled && this.tabValue(t, i) === this.value)) {
      return this.value;
    }
    const i = this.tabs.findIndex((t) => !t.disabled);
    return i >= 0 ? this.tabValue(this.tabs[i], i) : undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.updatePanels();
    if (typeof MutationObserver !== "undefined") {
      this.observer ??= new MutationObserver(() => this.updatePanels());
      this.observer.observe(this, { childList: true, attributes: true, attributeFilter: ["slot"] });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
    if (this.overflowRaf !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.overflowRaf);
      this.overflowRaf = null;
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has("overflowControls") || changed.has("tabs") || changed.has("size") || changed.has("variant")) {
      this.syncOverflowObserver();
      this.scheduleOverflowMeasure();
    }
  }

  private syncOverflowObserver(): void {
    if (!this.overflowControls || !this.listEl || typeof ResizeObserver === "undefined") {
      this.resizeObserver?.disconnect();
      if (!this.overflowControls) {
        this.canScrollStart = false;
        this.canScrollEnd = false;
      }
      return;
    }
    this.resizeObserver ??= new ResizeObserver(() => this.scheduleOverflowMeasure());
    this.resizeObserver.disconnect();
    this.resizeObserver.observe(this.listEl);
  }

  private scheduleOverflowMeasure(): void {
    if (!this.overflowControls || !this.listEl) return;
    if (this.overflowRaf !== null) return;
    const measure = () => {
      this.overflowRaf = null;
      const el = this.listEl;
      if (!el || !this.overflowControls) return;
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (maxScroll <= 1) {
        this.canScrollStart = false;
        this.canScrollEnd = false;
        return;
      }
      const pos = Math.abs(el.scrollLeft);
      this.canScrollStart = pos > 1;
      this.canScrollEnd = pos < maxScroll - 1;
    };
    if (typeof requestAnimationFrame === "function") {
      this.overflowRaf = requestAnimationFrame(measure);
    } else {
      measure();
    }
  }

  private scrollByStep(direction: -1 | 1): void {
    const el = this.listEl;
    if (!el) return;
    const rtl = typeof getComputedStyle === "function" && getComputedStyle(this).direction === "rtl";
    const step = Math.max(120, Math.round(el.clientWidth * 0.7)) * direction * (rtl ? -1 : 1);
    const reduced =
      typeof globalThis.matchMedia === "function" && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy?.({ left: step, behavior: reduced ? "instant" : "smooth" });
    this.scheduleOverflowMeasure();
  }

  private updatePanels() {
    if (!this.children) return;
    const next = new Set<string>();
    for (const c of this.children) {
      const slot = c.getAttribute("slot");
      if (slot) next.add(slot);
    }
    this.panelSlots = next;
  }

  private select(v: string) {
    if (v === this.selectedValue) return;
    this.value = v;
    this.dispatchEvent(new CustomEvent("lustrous-change", { detail: { value: v }, bubbles: false, composed: false }));
  }

  private onKeydown(e: KeyboardEvent) {
    const list = [...this.buttons];
    if (!list.length) return;
    const rtl = getComputedStyle(this).direction === "rtl";
    const i = Math.max(0, list.indexOf((this.shadowRoot!.activeElement as HTMLButtonElement) ?? list[0]));
    let next: number;
    switch (e.key) {
      case "ArrowRight":
        next = i + (rtl ? -1 : 1);
        break;
      case "ArrowLeft":
        next = i + (rtl ? 1 : -1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = list.length - 1;
        break;
      default:
        return;
    }
    e.preventDefault();
    const idx = (next + list.length) % list.length;
    const btn = list[idx];
    btn.focus();
    btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (!this.tabs[idx]?.disabled) this.select(this.tabValue(this.tabs[idx], idx));
  }

  protected override render() {
    const selected = this.selectedValue;
    const selectedIndex =
      selected !== undefined ? this.tabs.findIndex((t, i) => !t.disabled && this.tabValue(t, i) === selected) : -1;
    const tabStopIndex = selectedIndex >= 0 ? selectedIndex : this.tabs.length > 0 ? 0 : -1;
    const activePanelExists = selected !== undefined && selectedIndex >= 0 && this.panelSlots.has(selected);
    const centered = this.align === "center";
    const tabList = html`<div
      part="list"
      class=${centered ? "list centered" : "list"}
      role="tablist"
      aria-label=${this.label || nothing}
      @keydown=${this.onKeydown}
      @scroll=${this.overflowControls ? () => this.scheduleOverflowMeasure() : nothing}
    >
      ${this.tabs.map((tab, i) => {
        const v = this.tabValue(tab, i);
        const isSelected = i === selectedIndex;
        const controlsId = isSelected && activePanelExists ? `panel-${i}` : nothing;
        return html`<button
          part=${isSelected ? "tab tab-selected" : "tab"}
          class="tab state-layer focus-ring"
          role="tab"
          type="button"
          id="tab-${i}"
          aria-selected=${isSelected ? "true" : "false"}
          aria-controls=${controlsId}
          aria-disabled=${tab.disabled ? "true" : nothing}
          tabindex=${i === tabStopIndex ? "0" : "-1"}
          @click=${() => !tab.disabled && this.select(v)}
        >
          ${tab.icon ? renderIcon(tab.icon, "xs") : nothing}
          <span>${tab.label}</span>
        </button>`;
      })}
    </div>`;
    const bar = centered ? html`<div class="list-wrap">${tabList}</div>` : tabList;
    const barWithControls = this.overflowControls
      ? html`<div class="bar-shell">
          <button
            type="button"
            part="scroll-start"
            class="scroll-btn start focus-ring state-layer"
            aria-label=${this.scrollLeftLabel}
            ?hidden=${!this.canScrollStart}
            @click=${() => this.scrollByStep(-1)}
          >
            ${renderIcon("chevronLeft", "s")}
          </button>
          ${bar}
          <button
            type="button"
            part="scroll-end"
            class="scroll-btn end focus-ring state-layer"
            aria-label=${this.scrollRightLabel}
            ?hidden=${!this.canScrollEnd}
            @click=${() => this.scrollByStep(1)}
          >
            ${renderIcon("chevronRight", "s")}
          </button>
        </div>`
      : bar;
    return html`${barWithControls}
      ${activePanelExists
        ? html`<div
            part="panel"
            class="panel"
            id="panel-${selectedIndex}"
            role="tabpanel"
            tabindex="0"
            aria-labelledby="tab-${selectedIndex}"
          >
            <slot name=${selected!}></slot>
          </div>`
        : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-tabs": LustrousTabs;
  }
}
