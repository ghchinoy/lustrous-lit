import { css, html, nothing, unsafeCSS, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { LustrousScrollFocusController } from "../../internal/scroll-focus.js";
import { keywordRules, spacingRules, toCss } from "../../internal/style-gen.js";
import { breakpoints } from "../../theme/tokens.js";
import { LustrousBox, lustrousBoxStyles } from "../lustrous-box/lustrous-box.js";

export type LustrousScrollableBoxScrim = "both" | "start" | "end" | "none";
export type LustrousScrollbarVisibility = "hover" | "always" | "hidden";

/** Composed bubbling event dispatched by sticky descendants to suppress the start vertical scrim. */
export const LUSTROUS_STICKY_START_EVENT = "lustrous-sticky-start";
/** Light-DOM attribute marker checked on slotted content to suppress the start vertical scrim. */
export const LUSTROUS_STICKY_START_ATTR = "data-lustrous-sticky-start";

/**
 * Notifies the nearest enclosing `<lustrous-scrollable-box>` whether a sticky header
 * or element is pinned at its start edge so the top vertical scrim can be suppressed
 * across shadow and slot boundaries.
 */
export function notifyStickyStart(source: Element, active: boolean): void {
  source.dispatchEvent(
    new CustomEvent<{ active: boolean; source: Element }>(LUSTROUS_STICKY_START_EVENT, {
      detail: { active, source },
      bubbles: true,
      composed: true,
    }),
  );
}

function flatContains(root: Node, node: Node | null | undefined): boolean {
  for (let n: Node | null | undefined = node; n; ) {
    if (n === root) return true;
    n = (n instanceof Element ? n.assignedSlot : null) ?? n.parentNode ?? (n as ShadowRoot).host ?? null;
  }
  return false;
}

function formatScrollPadding(value: number | string | undefined): string {
  if (value === undefined || value === null) return "auto";
  if (typeof value === "number") return Number.isFinite(value) ? `${value}px` : "auto";
  const trimmed = value.trim();
  if (!trimmed) return "auto";
  return /^-?\d+(?:\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

const SCRIM = "var(--_lustrous-scrim-size, 36px)";
const fadeY = (start: boolean, end: boolean) =>
  `linear-gradient(to bottom, ${start ? `transparent 0, black min(${SCRIM}, var(--_ys, 0px))` : "black 0"}, ${
    end ? `black calc(100% - min(${SCRIM}, var(--_ye, 0px))), transparent 100%` : "black 100%"
  })`;
const fadeX = (start: boolean, end: boolean) =>
  `linear-gradient(to var(--_x-dir, right), ${start ? `transparent 0, black min(${SCRIM}, var(--_xs, 0px))` : "black 0"}, ${
    end ? `black calc(100% - min(${SCRIM}, var(--_xe, 0px))), transparent 100%` : "black 100%"
  })`;

const OVERFLOW = ["auto", "hidden", "scroll", "visible"] as const;

/**
 * `<lustrous-scrollable-box>` — Scroll container with thin scrollbars, edge scrim fades,
 * and automatic keyboard `tabindex="0"` when overflowing.
 *
 * @slot - Scrollable content.
 * @csspart viewport - The scrolling element.
 * @csspart content - The padded flex-column content wrapper.
 * @fires scroll - Native-style `scroll` event re-dispatched from the viewport (not bubbling).
 */
@customElement("lustrous-scrollable-box")
export class LustrousScrollableBox extends LustrousBox {
  static override styles = [
    ...lustrousBoxStyles,
    css`
      :host {
        display: flex !important;
        flex-direction: column;
        overflow: hidden !important;
        padding: 0 !important;
        min-height: 0;
      }
      .viewport {
        --_lustrous-scrim-size: 36px;
        --_x-dir: right;
        --_scroll-pad-top: auto;
        --_scroll-pad-bottom: auto;
        scroll-padding-top: var(--_scroll-pad-top);
        scroll-padding-bottom: var(--_scroll-pad-bottom);
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        outline: none;
        scrollbar-width: thin;
        scrollbar-color: transparent transparent;
        transition: scrollbar-color 150ms ease-in-out;
        border-radius: inherit;
      }
      .viewport.scrim-responsive {
        --_lustrous-scrim-size: var(--_lustrous-scrim-size-desktop, 36px);
      }
      @media ${unsafeCSS(breakpoints.mobile)} {
        .viewport.scrim-responsive {
          --_lustrous-scrim-size: var(--_lustrous-scrim-size-mobile, 36px);
        }
      }
      /* Route focus-ring to the outer host when the scrollable viewport matches :focus-visible
         so dynamic edge scrims on .viewport never fade the ring. Enabled by default (inset)
         unless focus-ring="false"; focus-ring="outset" (or boolean focus-ring) uses outset offset. */
      :host(:not([focus-ring="false"]):state(viewport-focus-visible)) {
        outline: var(--lustrous-focus-ring-width) solid var(--lustrous-focus-ring-color);
        outline-offset: var(--lustrous-focus-ring-inset-offset);
      }
      :host([focus-ring]:not([focus-ring="false"]):not([focus-ring="inset"]):state(viewport-focus-visible)) {
        outline-offset: var(--lustrous-focus-ring-offset);
      }
      :host(:is([background="code"], [background="surface-inverted"])[focus-ring]:not([focus-ring="false"]):not([focus-ring="inset"]):state(viewport-focus-visible)) {
        outline-color: var(--lustrous-color-on-surface);
      }
      :host([focus-ring="false"]:state(viewport-focus-visible)) {
        outline: none;
      }
      :host(:hover) .viewport,
      .viewport:focus-within,
      :host([scrollbar="always"]) .viewport {
        scrollbar-color: var(--lustrous-color-surface-container-highest) transparent;
      }
      .viewport:active {
        scrollbar-color: var(--lustrous-color-outline) transparent;
      }
      :host([scrollbar="hidden"]) .viewport {
        scrollbar-width: none;
      }
      :host([scrollbar="hidden"]) .viewport::-webkit-scrollbar {
        display: none;
      }
      .content {
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        min-height: 100%;
        width: 100%;
      }
      :host([overflow-x="auto"]) .content,
      :host([overflow-x="scroll"]) .content,
      :host([overflow="auto"]) .content,
      :host([overflow="scroll"]) .content,
      .scroll-x .content {
        min-width: fit-content;
      }
      :host(:dir(rtl)) .viewport {
        --_x-dir: left;
      }
      :host([dir="ltr"]) .viewport {
        --_x-dir: right;
      }
      :host([dir="rtl"]) .viewport {
        --_x-dir: left;
      }
      @media (forced-colors: active) {
        .viewport {
          scrollbar-color: auto;
        }
        :host(:not([focus-ring="false"]):state(viewport-focus-visible)),
        :host(:is([background="code"], [background="surface-inverted"])[focus-ring]:not([focus-ring="false"]):not([focus-ring="inset"]):state(viewport-focus-visible)) {
          outline-color: Highlight;
        }
      }
    `,
    toCss(
      keywordRules("overflow", "overflow", OVERFLOW).replaceAll(") {", ") .viewport {"),
      keywordRules("overflow-x", "overflow-x", OVERFLOW).replaceAll(") {", ") .viewport {"),
      keywordRules("overflow-y", "overflow-y", OVERFLOW).replaceAll(") {", ") .viewport {"),
      spacingRules("padding", ".content"),
      `.viewport.scrim-y-both { mask-image: ${fadeY(true, true)}; }
       .viewport.scrim-y-start { mask-image: ${fadeY(true, false)}; }
       .viewport.scrim-y-end { mask-image: ${fadeY(false, true)}; }
       .viewport.scrim-x-both { mask-image: ${fadeX(true, true)}; }
       .viewport.scrim-x-start { mask-image: ${fadeX(true, false)}; }
       .viewport.scrim-x-end { mask-image: ${fadeX(false, true)}; }
       .viewport.scrim-xy-both { mask-image: ${fadeY(true, true)}, ${fadeX(true, true)}; mask-composite: intersect; }
       .viewport.scrim-xy-start { mask-image: ${fadeY(true, false)}, ${fadeX(true, false)}; mask-composite: intersect; }
       .viewport.scrim-xy-end { mask-image: ${fadeY(false, true)}, ${fadeX(false, true)}; mask-composite: intersect; }
       .viewport.scrim-y-both.sticky-start { mask-image: ${fadeY(false, true)}; }
       .viewport.scrim-y-start.sticky-start { mask-image: none; }
       .viewport.scrim-xy-both.sticky-start { mask-image: ${fadeY(false, true)}, ${fadeX(true, true)}; mask-composite: intersect; }
       .viewport.scrim-xy-start.sticky-start { mask-image: ${fadeX(true, false)}; mask-composite: add; }
       @media (max-height: 480px) {
         .viewport.scrim-y-both,
         .viewport.scrim-y-both.sticky-start,
         .viewport.scrim-y-start,
         .viewport.scrim-y-start.sticky-start,
         .viewport.scrim-y-end { mask-image: none; }
         .viewport.scrim-xy-both,
         .viewport.scrim-xy-both.sticky-start { mask-image: ${fadeX(true, true)}; mask-composite: add; }
         .viewport.scrim-xy-start,
         .viewport.scrim-xy-start.sticky-start { mask-image: ${fadeX(true, false)}; mask-composite: add; }
         .viewport.scrim-xy-end { mask-image: ${fadeX(false, true)}; mask-composite: add; }
       }`,
    ),
  ];

  /** Edge fade: `both` (default), `start`, `end`, `none`. `"true"`/`"false"` are accepted as `both`/`none`. */
  @property({ reflect: true }) scrim: LustrousScrollableBoxScrim | "true" | "false" = "both";
  /** Edge scrim fade length in pixels; scoped per viewport so nested scroll boxes do not inherit it. @default 36 */
  @property({ type: Number, reflect: true, attribute: "scrim-size" }) scrimSize = 36;
  /** Optional edge scrim fade length in pixels on mobile viewports (`<= 768px`). */
  @property({ type: Number, reflect: true, attribute: "mobile-scrim-size" }) mobileScrimSize?: number;
  /** Scroll distance threshold in pixels treated as flush with an edge. @default 2 */
  @property({ type: Number, attribute: "overflow-edge-threshold" }) overflowEdgeThreshold = 2;
  /** Top `scroll-padding-top` on the inner viewport (px when numeric, or CSS length / `var(...)`). */
  @property({ attribute: "scroll-padding-top" }) scrollPaddingTop?: number | string;
  /** Bottom `scroll-padding-bottom` on the inner viewport (px when numeric, or CSS length / `var(...)`). */
  @property({ attribute: "scroll-padding-bottom" }) scrollPaddingBottom?: number | string;
  /** Suppresses the top vertical edge scrim (e.g. while a sticky header is pinned at the start edge). */
  @property({ type: Boolean, reflect: true, attribute: "suppress-start-scrim" }) suppressStartScrim = false;
  /** Scrollbar visibility: `hover` (default), `always`, `hidden`. */
  @property({ reflect: true }) scrollbar: LustrousScrollbarVisibility = "hover";
  /** Compact scrollbar hint. */
  @property({ type: Boolean, reflect: true }) compact = false;
  /** Accessible name; when set, the viewport is a named `region`. */
  @property() label = "";

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "dir", "data-scroll-inactive"];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if ((name === "dir" || name === "data-scroll-inactive") && old !== value) {
      this.scrollFocus.scheduleMeasure();
    }
  }

  @query(".viewport") private viewport!: HTMLDivElement;
  @query(".content") private contentEl?: HTMLDivElement;
  @state() private stickyStartActive = false;
  private readonly internals: ElementInternals | undefined =
    typeof this.attachInternals === "function" ? this.attachInternals() : undefined;
  private readonly stickySources = new Set<Element>();
  private hasSlottedStickyStart = false;
  private scrollRaf = 0;
  private lastYs = Number.NaN;
  private lastYe = Number.NaN;
  private lastXs = Number.NaN;
  private lastXe = Number.NaN;
  private readonly scrollFocus = new LustrousScrollFocusController(this, {
    active: () => !this.hasAttribute("data-scroll-inactive"),
    targets: {
      viewport: {
        getElement: () => this.viewport,
        getContentElements: () => [this.contentEl],
      },
    },
    threshold: () => this.edgeThreshold,
    onMeasure: (states) => {
      if (this.scrollRaf) {
        cancelAnimationFrame(this.scrollRaf);
        this.scrollRaf = 0;
      }
      const v = this.viewport;
      if (!v?.style) return;
      this.syncStickyStartState();
      this.updateScrimOffsets(
        v,
        this.edgeThreshold,
        states.viewport.maxY,
        states.viewport.maxX,
        states.viewport.scrollTop,
        states.viewport.scrollLeft,
      );
    },
  });

  private setViewportFocusVisible(active: boolean): void {
    const states = this.internals?.states;
    if (!states) return;
    if (active) states.add("viewport-focus-visible");
    else states.delete("viewport-focus-visible");
  }

  private syncViewportFocusVisible = () => {
    const v = this.viewport;
    this.setViewportFocusVisible(Boolean(v && v.matches(":focus-visible")));
  };

  private onViewportBlur = () => {
    this.setViewportFocusVisible(false);
  };

  /** The element that scrolls (for `scrollTo`, `scrollTop`, etc.). */
  get scrollElement(): HTMLElement {
    return this.viewport;
  }

  private containsOwnStickyAttr(root: Element): boolean {
    if (root.hasAttribute(LUSTROUS_STICKY_START_ATTR)) return true;
    if (root.tagName === "LUSTROUS-SCROLLABLE-BOX") return false;
    for (const child of root.children) {
      if (this.containsOwnStickyAttr(child)) return true;
    }
    return false;
  }

  private syncStickyStartState(): void {
    for (const el of this.stickySources) {
      if (!el.isConnected || !flatContains(this, el)) this.stickySources.delete(el);
    }
    this.stickyStartActive = this.stickySources.size > 0 || this.hasSlottedStickyStart;
  }

  private onStickyStartChange = (e: Event) => {
    const ev = e as CustomEvent<{ active: boolean; source?: Element }>;
    ev.stopPropagation();
    const source = ev.detail?.source ?? (e.target instanceof Element ? e.target : null);
    if (!source) return;
    if (ev.detail.active && source.isConnected) this.stickySources.add(source);
    else this.stickySources.delete(source);
    this.syncStickyStartState();
  };

  private scanSlottedStickyStart(slot: HTMLSlotElement | null): void {
    const assigned = slot?.assignedElements({ flatten: true }) ?? [];
    this.hasSlottedStickyStart = assigned.some((el) => this.containsOwnStickyAttr(el));
    this.syncStickyStartState();
  }

  private onSlotChange = (e: Event) => {
    this.scanSlottedStickyStart(e.currentTarget as HTMLSlotElement | null);
    this.scrollFocus.scheduleMeasure();
  };

  private syncScrimVars(): void {
    const v = this.viewport;
    if (!v?.style) return;
    const desktopPx = Number.isFinite(this.scrimSize) ? Math.max(0, this.scrimSize) : 36;
    if (this.mobileScrimSize !== undefined && Number.isFinite(this.mobileScrimSize)) {
      const mobilePx = Math.max(0, this.mobileScrimSize);
      v.style.removeProperty("--_lustrous-scrim-size");
      v.style.setProperty("--_lustrous-scrim-size-desktop", `${desktopPx}px`);
      v.style.setProperty("--_lustrous-scrim-size-mobile", `${mobilePx}px`);
    } else {
      v.style.removeProperty("--_lustrous-scrim-size-desktop");
      v.style.removeProperty("--_lustrous-scrim-size-mobile");
      v.style.setProperty("--_lustrous-scrim-size", `${desktopPx}px`);
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener(LUSTROUS_STICKY_START_EVENT, this.onStickyStartChange);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener(LUSTROUS_STICKY_START_EVENT, this.onStickyStartChange);
    this.setViewportFocusVisible(false);
    if (this.scrollRaf) {
      cancelAnimationFrame(this.scrollRaf);
      this.scrollRaf = 0;
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.syncScrimVars();
    this.scanSlottedStickyStart(this.renderRoot.querySelector<HTMLSlotElement>("slot:not([name])"));
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if ((changed.has("scrimSize") || changed.has("mobileScrimSize")) && this.viewport) {
      this.syncScrimVars();
    }
    if (
      this.viewport &&
      this.scrimMode !== "none" &&
      ((changed.has("scrim") && changed.get("scrim") !== undefined) ||
        (changed.has("scrimSize") && changed.get("scrimSize") !== undefined) ||
        (changed.has("mobileScrimSize") && changed.get("mobileScrimSize") !== undefined))
    ) {
      const state = this.scrollFocus.getState("viewport");
      this.updateScrimOffsets(this.viewport, this.edgeThreshold, state.maxY || undefined, state.maxX || undefined);
    }
    if (changed.has("scrollPaddingTop") && this.viewport?.style) {
      this.viewport.style.setProperty("--_scroll-pad-top", formatScrollPadding(this.scrollPaddingTop));
    }
    if (changed.has("scrollPaddingBottom") && this.viewport?.style) {
      this.viewport.style.setProperty("--_scroll-pad-bottom", formatScrollPadding(this.scrollPaddingBottom));
    }
  }

  private get maxScrimSize(): number {
    const desktopPx = Number.isFinite(this.scrimSize) ? Math.max(0, this.scrimSize) : 36;
    const mobilePx =
      this.mobileScrimSize !== undefined && Number.isFinite(this.mobileScrimSize)
        ? Math.max(0, this.mobileScrimSize)
        : 0;
    return Math.max(desktopPx, mobilePx);
  }

  private get edgeThreshold(): number {
    return Math.max(0, Number.isFinite(this.overflowEdgeThreshold) ? this.overflowEdgeThreshold : 2);
  }

  private onScroll() {
    if (this.stickySources.size > 0) this.syncStickyStartState();
    if (this.isConnected && this.scrimMode !== "none" && !this.scrollRaf) {
      this.scrollRaf = requestAnimationFrame(() => {
        this.scrollRaf = 0;
        this.updateScrimOffsets();
      });
    }
    this.dispatchEvent(new Event("scroll"));
  }

  private updateScrimOffsets(
    v = this.viewport,
    threshold = this.edgeThreshold,
    maxY?: number,
    maxX?: number,
    scrollTop?: number,
    scrollLeft?: number,
  ): void {
    if (!v?.style || this.scrimMode === "none") return;
    const resolvedMaxY = maxY ?? v.scrollHeight - v.clientHeight;
    const resolvedMaxX = maxX ?? v.scrollWidth - v.clientWidth;
    const maxScrim = this.maxScrimSize;
    const clamp = (distance: number) => (distance <= threshold ? 0 : Math.min(maxScrim, distance));
    const top = Math.max(0, scrollTop ?? v.scrollTop);
    const x = Math.abs(scrollLeft ?? v.scrollLeft);
    const ys = clamp(top);
    const ye = clamp(Math.max(0, resolvedMaxY - top));
    const xs = clamp(x);
    const xe = clamp(Math.max(0, resolvedMaxX - x));
    if (ys !== this.lastYs) {
      this.lastYs = ys;
      v.style.setProperty("--_ys", `${ys}px`);
    }
    if (ye !== this.lastYe) {
      this.lastYe = ye;
      v.style.setProperty("--_ye", `${ye}px`);
    }
    if (xs !== this.lastXs) {
      this.lastXs = xs;
      v.style.setProperty("--_xs", `${xs}px`);
    }
    if (xe !== this.lastXe) {
      this.lastXe = xe;
      v.style.setProperty("--_xe", `${xe}px`);
    }
  }

  private get scrimMode(): LustrousScrollableBoxScrim {
    if (this.scrim === "true") return "both";
    if (this.scrim === "false") return "none";
    return this.scrim;
  }

  protected override render() {
    const mode = this.scrimMode;
    const canScrollX = this.scrollFocus.canScrollX("viewport");
    const canScrollY = this.scrollFocus.canScrollY("viewport");
    const axes = `${canScrollX ? "x" : ""}${canScrollY ? "y" : ""}`;
    const scrimClass = mode !== "none" && axes ? `scrim-${axes}-${mode}` : "";
    const responsiveScrim = this.mobileScrimSize !== undefined && Number.isFinite(this.mobileScrimSize) ? "scrim-responsive" : "";
    const stickyClass = this.suppressStartScrim || this.stickyStartActive ? "sticky-start" : "";
    const named = !!this.label;
    return html`<div
      part="viewport"
      class="viewport ${scrimClass} ${responsiveScrim} ${stickyClass} ${canScrollX ? "scroll-x" : ""}"
      role=${named ? "region" : nothing}
      aria-label=${named ? this.label : nothing}
      tabindex=${this.scrollFocus.tabIndex("viewport")}
      @scroll=${this.onScroll}
      @focus=${this.syncViewportFocusVisible}
      @blur=${this.onViewportBlur}
      @keydown=${this.syncViewportFocusVisible}
      @pointerdown=${this.syncViewportFocusVisible}
    >
      <div part="content" class="content"><slot @slotchange=${this.onSlotChange}></slot></div>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-scrollable-box": LustrousScrollableBox;
  }
}
