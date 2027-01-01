import { css, html, isServer, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import {
  allFocusable,
  autoPosition,
  composedContains,
  firstFocusable,
  floatingResetCss,
  type FloatingAlign,
  type FloatingOptions,
  type FloatingSide,
} from "../../internal/floating.js";
import { HoverIntentController } from "../../internal/hover-intent.js";
import { registerOpenModal, unregisterOpenModal } from "../../internal/modal-registry.js";
import { expandInCss } from "../../internal/motion.js";
import { LustrousScrollFocusController, scrollFocusRingCss } from "../../internal/scroll-focus.js";
import { getConnectedSnackbars } from "../../internal/snackbar-registry.js";
import { setHostVar, toCss } from "../../internal/style-gen.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousViewportController } from "../../theme/media.js";
import { LustrousShortcutScopeController } from "../../internal/shortcut-scope.js";
import { lustrousBase, lustrousType } from "../../theme/theme.js";
import "../lustrous-bottom-sheet/lustrous-bottom-sheet.js";
import type { LustrousPaddingValue } from "../lustrous-box/lustrous-box.js";
import "../lustrous-button/lustrous-button.js";
import { close } from "../../icons/close.js";
import { registerCoreLustrousIcons } from "../../icons/runtime.js";
import "../lustrous-icon-button/lustrous-icon-button.js";

registerCoreLustrousIcons({ close });

export type LustrousPopoverSide = FloatingSide;
export type LustrousPopoverSize = "s" | "m" | "l";
export type LustrousPopoverActionEvent = CustomEvent<{ action: "primary" | "secondary" }>;
export type { LustrousToggleEvent } from "../../theme/events.js";

const ARROW_CENTER = svg`<svg class="arrow center" aria-hidden="true" width="26" height="12" viewBox="0 0 26 12"><path d="M10.8293 1.28394L6.00979 9.43927C5.06779 11.0333 3.38046 12 1.56075 12L0 12L26 12L24.7838 12C23.0035 12 21.3469 11.0747 20.3931 9.53563L15.2492 1.23576C14.2151 -0.432753 11.8285 -0.406738 10.8293 1.28394Z"/></svg>`;
const ARROW_CORNER = svg`<svg class="arrow corner" aria-hidden="true" width="21" height="12" viewBox="0 0 21 12"><path d="M0 2.80146L0 11.9997L21 12L20.4391 11.9997C17.5718 11.9997 14.8137 10.3228 12.733 8.35286L4.72653 0.772565C2.94228 -0.91671 0 0.346291 0 2.80146Z"/></svg>`;
const ARROW_WALL = svg`<svg class="arrow wall" aria-hidden="true" width="12" height="21" viewBox="0 0 12 21"><path d="M0 0 H12 V21 C12 18 10 14 7 11 C4 8 2 5 0 0 Z"/></svg>`;

let uid = 0;

const SNACKBAR_EXEMPT_SELECTOR = "[data-lustrous-snackbar-viewport], lustrous-snackbar";

/**
 * `<lustrous-popover>` — Unified anchored interactive popover and rich hover card rendered
 * in the browser's top layer via the Popover API.
 *
 * - Supports directional SVG arrows (`arrow`, default `true`) with square-corner alignment
 *   for `align="start" | "end"`, or flat-cornered panels (`arrow="false"`).
 * - Click-activated by default (`open-on-hover` false) or hover-triggered (`open-on-hover`).
 * - Setting `close-label` on a click-activated popover adds a close icon button and applies
 *   a modal focus trap while marking outside siblings `inert` and `aria-hidden="true"`.
 * - Setting `mobile-drawer` switches automatically to `<lustrous-bottom-sheet>` at `<= 768px`.
 *
 * @slot - Trigger element (or pass `slot="trigger"`).
 * @slot content - Rich or interactive content rendered below `heading` / `content`.
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` when opened or closed.
 * @fires lustrous-action - `CustomEvent<{ action: "primary" | "secondary" }>` (cancelable).
 * @csspart panel - The floating `role="dialog"` panel.
 * @csspart close-button - The optional modal close icon button (`close-label`).
 * @csspart actions - The optional action button row.
 */
@customElement("lustrous-popover")
export class LustrousPopover extends LustrousElement {
  static override styles = [
    lustrousBase,
    toCss(floatingResetCss),
    css`
      :host {
        display: inline-block;
        text-align: inherit;
      }
      .trigger-wrap {
        display: contents;
      }
      .panel {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        max-width: min(320px, calc(100vw - 32px));
        max-height: var(--_lustrous-popover-max-height, calc(100vh - 32px));
        overflow: visible;
        padding: 0;
        border-radius: var(--lustrous-radius-xl);
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        filter: drop-shadow(0 4px 20px var(--lustrous-color-elevation2));
        text-align: start;
        overflow-wrap: break-word;
        outline: none;
        z-index: var(--lustrous-z-dropdown);
      }
      .panel:not(:popover-open) {
        display: none;
      }
      .panel.non-interactive {
        pointer-events: none;
      }
      :host([arrow="false"]) .panel {
        border: 1px solid var(--lustrous-color-outline-variant);
        border-radius: var(--lustrous-radius-l);
        box-shadow: var(--lustrous-elevation-level2);
        filter: none;
      }
      :host([elevation="1"][arrow="false"]) .panel {
        box-shadow: var(--lustrous-elevation-level1);
      }
      :host([size]) .panel {
        max-width: calc(100vw - 32px);
      }
      :host([size="s"]) .panel {
        width: 256px;
      }
      :host([size="m"]) .panel {
        width: 320px;
      }
      :host([size="l"]) .panel {
        width: 400px;
      }
      .panel[data-corner="top-left"] {
        border-top-left-radius: 0;
      }
      .panel[data-corner="top-right"] {
        border-top-right-radius: 0;
      }
      .panel[data-corner="bottom-left"] {
        border-bottom-left-radius: 0;
      }
      .panel[data-corner="bottom-right"] {
        border-bottom-right-radius: 0;
      }
      .scroll {
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-s);
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        padding: var(--lustrous-space-l);
        border-radius: inherit;
      }
      :host([padding]) .scroll {
        padding: var(--_lustrous-popover-padding);
      }
      .header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--lustrous-space-s);
      }
      .spacer {
        flex: 1 1 auto;
      }
      .close-btn {
        margin-top: -2px;
        margin-inline-end: -4px;
      }
      .heading {
        min-width: 0;
        ${lustrousType("body-large-emphasized")}
      }
      .body {
        color: var(--lustrous-color-on-surface-variant);
        ${lustrousType("body-medium")}
      }
      .actions {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: var(--lustrous-space-s);
        padding-top: var(--lustrous-space-xs);
      }
      .arrow {
        position: absolute;
        display: block;
        pointer-events: none;
      }
      .arrow path {
        fill: var(--lustrous-color-surface-bright);
      }
      .panel[data-side="bottom"] .arrow {
        top: -11px;
      }
      .panel[data-side="top"] .arrow {
        bottom: -11px;
      }
      .panel[data-side="right"] .arrow {
        left: -11px;
      }
      .panel[data-side="left"] .arrow {
        right: -11px;
      }
      .arrow.center {
        left: var(--_lustrous-arrow, 50%);
      }
      .panel[data-corner$="left"] .arrow.corner {
        left: 0;
      }
      .panel[data-corner$="right"] .arrow.corner {
        right: 0;
      }
      .arrow.wall {
        top: var(--_lustrous-arrow, 0);
      }
      .panel[data-corner^="bottom"] .arrow.wall {
        top: auto;
        bottom: 0;
      }
      .panel[data-side="top"] .arrow.center {
        transform: scaleY(-1);
      }
      .panel[data-side="top"][data-corner="bottom-left"] .arrow.corner {
        transform: scaleY(-1);
      }
      .panel[data-side="top"][data-corner="bottom-right"] .arrow.corner {
        transform: scale(-1, -1);
      }
      .panel[data-side="bottom"][data-corner="top-right"] .arrow.corner {
        transform: scaleX(-1);
      }
      .panel[data-side="left"] .arrow.wall {
        transform: scaleX(-1);
      }
      .panel[data-side="left"][data-corner^="bottom"] .arrow.wall {
        transform: scale(-1, -1);
      }
      .panel[data-side="right"][data-corner^="bottom"] .arrow.wall {
        transform: scaleY(-1);
      }
      @media (forced-colors: active) {
        .panel {
          border: 1px solid CanvasText;
          filter: none;
        }
        .arrow {
          display: none;
        }
      }
    `,
    toCss(expandInCss(".panel:popover-open")),
    toCss(scrollFocusRingCss(".scroll")),
  ];

  @property({ type: Boolean, reflect: true }) open = false;

  /** Renders the directional SVG arrow and square-corner alignment rule (`arrow="false"` for a flat-cornered panel). */
  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  arrow = true;

  @property() heading = "";
  @property() content = "";
  @property() label = "";
  @property({ reflect: true }) side: LustrousPopoverSide = "bottom";
  @property({ reflect: true }) align: FloatingAlign = "center";
  @property({ type: Number }) offset?: number;
  @property({ type: Number, attribute: "align-offset" }) alignOffset = 0;
  /** Minimum viewport edge padding (px) used when flipping/clamping the floating panel. @default 8 */
  @property({ type: Number, attribute: "collision-padding" }) collisionPadding?: number;
  @property({ reflect: true }) size?: LustrousPopoverSize;
  @property({ reflect: true }) padding?: LustrousPaddingValue;
  @property({ attribute: "max-height" }) maxHeight?: string;
  @property({ reflect: true }) elevation?: "1" | "2";
  @property({ attribute: "primary-action" }) primaryAction = "";
  @property({ attribute: "secondary-action" }) secondaryAction = "";

  @property({
    reflect: true,
    attribute: "open-on-hover",
    converter: {
      fromAttribute: (v: string | null) => v !== null && v !== "false",
      toAttribute: (v: boolean) => (v ? "" : null),
    },
  })
  openOnHover = false;

  @property({ type: Number }) delay = 300;
  @property({ type: Number, attribute: "close-delay" }) closeDelay = 0;
  @property({ attribute: "close-label" }) closeLabel = "";
  /**
   * Whether the panel is interactive (`role="dialog"`, accepts pointer events, and manages focus).
   * Set `interactive="false"` for passive coachmarks (`pointer-events: none`, `popover="manual"`,
   * `aria-hidden="true"`, non-modal, no dialog role or close button). @default true
   */
  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  interactive = true;
  @property({ type: Boolean, reflect: true, attribute: "mobile-drawer" }) mobileDrawer = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ attribute: false }) anchor?: Element | null;

  @query(".panel") protected panel!: HTMLDivElement;
  @query(".scroll") private scrollEl?: HTMLDivElement;
  @state() private hasContentSlot = false;
  @state() private keepingDrawerMounted = false;
  protected trigger?: HTMLElement;
  private cleanupPosition?: () => void;
  private lastPopoverMode?: "auto" | "manual";
  private modalLockedElements: Array<{ el: HTMLElement; prevInert: boolean; prevAriaHidden: string | null }> = [];
  protected readonly panelId = `lustrous-popover-${++uid}`;
  protected dismissedAt = Number.NEGATIVE_INFINITY;
  protected openedByHover = false;
  private focusWasInside = false;
  private wasMobileDrawer = false;
  private openFocusGen = 0;
  private pendingOpenFocus?: Promise<void>;
  private readonly viewport = new LustrousViewportController(this);
  private readonly shortcutScope = new LustrousShortcutScopeController(this, { active: false });
  private readonly scrollFocus = new LustrousScrollFocusController(this, {
    active: () => this.open && this.interactive && !this.isMobileDrawer,
    targets: {
      scroll: () => (this.interactive ? this.scrollEl : null),
    },
  });
  private readonly hoverIntent = new HoverIntentController(this, {
    openDelay: () => this.delay,
    closeDelay: () => this.closeDelay,
    canOpen: () => this.openOnHover && this.usePopoverPanel && !this.blocked && !this.open,
    canClose: () => this.openOnHover && this.usePopoverPanel && this.open && this.openedByHover,
    isFocusInside: () => this.focusInPanel(),
    onOpen: () => {
      this.openedByHover = true;
      this.open = true;
    },
    onClose: () => {
      this.open = false;
    },
  });

  show(): void {
    this.open = true;
  }

  hide(): void {
    this.open = false;
  }

  toggle(): void {
    this.open = !this.open;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.hasContentSlot = !!this.querySelector('[slot="content"]');
    this.shortcutScope.setActive(this.open);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    ++this.openFocusGen;
    this.pendingOpenFocus = undefined;
    this.cleanupPosition?.();
    this.cleanupPosition = undefined;
    this.lastPopoverMode = undefined;
    this.removeManualDismiss();
    this.releaseModalLock();
  }

  private get isMobileDrawer(): boolean {
    return this.mobileDrawer && this.viewport.isMobile;
  }

  private get usePopoverPanel(): boolean {
    return !this.isMobileDrawer;
  }

  private get isModal(): boolean {
    return this.interactive && !this.openOnHover && Boolean(this.closeLabel);
  }

  private get blocked(): boolean {
    const hasLightDomContent =
      this.hasContentSlot || (typeof this.querySelector === "function" && !!this.querySelector('[slot="content"]'));
    const empty =
      !this.heading.trim() &&
      !this.content.trim() &&
      !hasLightDomContent &&
      !this.primaryAction &&
      !this.secondaryAction;
    return this.disabled || empty;
  }

  private get moveFocusOnOpen(): boolean {
    return this.interactive && !this.openOnHover && !this.openedByHover;
  }

  private get popoverMode(): "auto" | "manual" {
    return this.openOnHover || this.isModal || !this.interactive ? "manual" : "auto";
  }

  private get resolvedOffset(): number {
    return this.offset ?? (this.arrow ? 15 : 6);
  }

  private get triggerName(): string {
    const t = this.trigger;
    return t?.getAttribute("aria-label")?.trim() || t?.textContent?.trim() || "";
  }

  private static deepActive(): Element | null {
    let a: Element | null = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  private syncModalLock(): void {
    if (
      this.open &&
      this.isModal &&
      this.interactive &&
      this.usePopoverPanel &&
      Boolean(this.panel?.matches(":popover-open"))
    ) {
      registerOpenModal(this);
      this.applyModalLock();
    } else {
      this.releaseModalLock();
    }
  }

  /**
   * Builds `exemptTargets`, `exemptAncestors`, and `exemptShadowRoots` once per
   * modal open by walking upward from registered snackbars, light-DOM matches,
   * and matches inside any ShadowRoot along `this.panel`'s ancestor chain.
   */
  private collectModalLockExemptions(
    doc: Document,
    visitedShadowRoots: readonly ShadowRoot[],
  ): {
    exemptTargets: Set<HTMLElement>;
    exemptAncestors: Set<HTMLElement>;
    exemptShadowRoots: Set<ShadowRoot>;
  } {
    const exemptTargets = new Set<HTMLElement>();
    const exemptAncestors = new Set<HTMLElement>();
    const exemptShadowRoots = new Set<ShadowRoot>();

    const addTarget = (target: Element): void => {
      if (!(target instanceof HTMLElement) || exemptTargets.has(target)) return;
      exemptTargets.add(target);
      let node: Node | null = target.parentNode;
      while (node && node !== doc.body && node !== doc.documentElement) {
        if (node instanceof ShadowRoot) {
          if (exemptShadowRoots.has(node)) break;
          exemptShadowRoots.add(node);
          node = node.host;
        } else {
          if (node instanceof HTMLElement) {
            if (exemptAncestors.has(node)) break;
            exemptAncestors.add(node);
          }
          node = node.parentNode;
        }
      }
    };

    for (const el of getConnectedSnackbars(doc)) {
      addTarget(el);
    }
    for (const el of doc.querySelectorAll(SNACKBAR_EXEMPT_SELECTOR)) {
      addTarget(el);
    }
    for (const root of visitedShadowRoots) {
      for (const el of root.querySelectorAll(SNACKBAR_EXEMPT_SELECTOR)) {
        addTarget(el);
      }
    }

    return { exemptTargets, exemptAncestors, exemptShadowRoots };
  }

  /** Locks `el` (`inert` + `aria-hidden="true"`) while exempting snackbar viewports and their ancestors. */
  private lockSubtreeExceptSnackbar(
    el: HTMLElement,
    exemptTargets: ReadonlySet<HTMLElement>,
    exemptAncestors: ReadonlySet<HTMLElement>,
    exemptShadowRoots: ReadonlySet<ShadowRoot>,
  ): void {
    if (exemptTargets.has(el)) {
      return;
    }
    if (exemptAncestors.has(el)) {
      for (const child of el.children) {
        if (
          child instanceof HTMLElement &&
          child.localName !== "script" &&
          child.localName !== "style" &&
          child.localName !== "template"
        ) {
          this.lockSubtreeExceptSnackbar(child, exemptTargets, exemptAncestors, exemptShadowRoots);
        }
      }
      if (el.shadowRoot && exemptShadowRoots.has(el.shadowRoot)) {
        for (const child of el.shadowRoot.children) {
          if (
            child instanceof HTMLElement &&
            child.localName !== "script" &&
            child.localName !== "style" &&
            child.localName !== "template"
          ) {
            this.lockSubtreeExceptSnackbar(child, exemptTargets, exemptAncestors, exemptShadowRoots);
          }
        }
      }
      return;
    }
    this.modalLockedElements.push({
      el,
      prevInert: el.inert,
      prevAriaHidden: el.getAttribute("aria-hidden"),
    });
    el.inert = true;
    el.setAttribute("aria-hidden", "true");
  }

  private applyModalLock(): void {
    if (this.modalLockedElements.length > 0 || !this.panel) return;
    const doc = this.ownerDocument;
    const visitedShadowRoots: ShadowRoot[] = [];
    const chain: Array<{ curr: Node; parent: Node }> = [];

    let curr: Node | null = this.panel;
    while (curr && curr !== doc.body && curr !== doc.documentElement) {
      const parent: Node | null = curr.parentNode;
      if (parent) {
        chain.push({ curr, parent });
        curr = parent;
      } else if (curr instanceof ShadowRoot) {
        visitedShadowRoots.push(curr);
        curr = curr.host;
      } else {
        break;
      }
    }

    const { exemptTargets, exemptAncestors, exemptShadowRoots } = this.collectModalLockExemptions(
      doc,
      visitedShadowRoots,
    );

    for (const { curr: activeNode, parent } of chain) {
      for (const sibling of parent.childNodes) {
        if (
          sibling !== activeNode &&
          sibling instanceof HTMLElement &&
          sibling.localName !== "script" &&
          sibling.localName !== "style" &&
          sibling.localName !== "template"
        ) {
          this.lockSubtreeExceptSnackbar(sibling, exemptTargets, exemptAncestors, exemptShadowRoots);
        }
      }
    }
  }

  private releaseModalLock(): void {
    unregisterOpenModal(this);
    for (const { el, prevInert, prevAriaHidden } of this.modalLockedElements) {
      el.inert = prevInert;
      if (prevAriaHidden === null) el.removeAttribute("aria-hidden");
      else el.setAttribute("aria-hidden", prevAriaHidden);
    }
    this.modalLockedElements = [];
  }

  private get contentSlot(): HTMLSlotElement | null {
    return this.renderRoot.querySelector<HTMLSlotElement>('slot[name="content"]');
  }

  private onPanelKeyDown(e: KeyboardEvent): void {
    if (!this.isModal || !this.interactive || e.key !== "Tab") return;
    const scroll = this.scrollEl;
    const scrollFocusable = Boolean(scroll && scroll.getAttribute("tabindex") === "0");
    const assigned = this.contentSlot?.assignedElements({ flatten: true }) ?? [];
    const actions = this.panel.querySelectorAll<HTMLElement>("[part=actions]");
    const closeBtns = this.panel.querySelectorAll<HTMLElement>("[part=close-button]");
    const tabbables = [
      ...(scrollFocusable && scroll ? [scroll] : []),
      ...allFocusable(closeBtns),
      ...allFocusable(assigned),
      ...allFocusable(actions),
    ];
    if (tabbables.length === 0) {
      e.preventDefault();
      this.panel.focus({ preventScroll: true });
      return;
    }
    const first = tabbables[0]!;
    const last = tabbables[tabbables.length - 1]!;
    const active = LustrousPopover.deepActive();
    const matchesTabbable = (t: HTMLElement): boolean =>
      t === scroll ? active === scroll : composedContains(t, active);
    const insideTabbable = tabbables.some(matchesTabbable);
    if (!e.shiftKey) {
      if (!insideTabbable || matchesTabbable(last)) {
        e.preventDefault();
        first.focus();
      }
    } else if (!insideTabbable || matchesTabbable(first)) {
      e.preventDefault();
      last.focus();
    }
  }

  private focusInPanel(): boolean {
    const a = LustrousPopover.deepActive();
    if (!a) return false;
    if (this.panel && composedContains(this.panel, a)) return true;
    if (composedContains(this, a) && !(this.trigger && composedContains(this.trigger, a))) return true;
    return false;
  }

  private onDocPointerDown = (e: PointerEvent): void => {
    const path = e.composedPath();
    if (path.includes(this.panel) || (this.trigger && path.includes(this.trigger))) return;
    this.dismissedAt = performance.now();
    this.open = false;
  };

  private onDocKeyDown = (e: KeyboardEvent): void => {
    if (e.key !== "Escape" || !this.open || e.defaultPrevented) return;
    if (!this.shortcutScope.canHandleEscape(e)) return;
    e.preventDefault();
    e.stopPropagation();
    this.dismissedAt = performance.now();
    this.focusWasInside = this.focusInPanel() || this.isModal;
    this.open = false;
  };

  private addManualDismiss(): void {
    document.addEventListener("pointerdown", this.onDocPointerDown, true);
    document.addEventListener("keydown", this.onDocKeyDown, true);
  }

  private removeManualDismiss(): void {
    document.removeEventListener("pointerdown", this.onDocPointerDown, true);
    document.removeEventListener("keydown", this.onDocKeyDown, true);
  }

  private resolveAssignedTrigger(): HTMLElement | undefined {
    const named = this.renderRoot
      .querySelector<HTMLSlotElement>('slot[name="trigger"]')
      ?.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
    if (named) return named;
    return this.renderRoot
      .querySelector<HTMLSlotElement>("slot:not([name])")
      ?.assignedElements({ flatten: true })[0] as HTMLElement | undefined;
  }

  private onTriggerSlotChange(): void {
    const el = this.resolveAssignedTrigger();
    if (el === this.trigger) return;
    this.trigger?.removeEventListener("click", this.onTriggerClick);
    this.trigger = el;
    el?.addEventListener("click", this.onTriggerClick);
    this.syncTriggerAria();
    this.requestUpdate();
  }

  private onContentSlotChange(e: Event): void {
    const nodes = (e.target as HTMLSlotElement).assignedNodes({ flatten: true });
    this.hasContentSlot = nodes.some((n) => n.nodeType === 1 || Boolean(n.textContent?.trim()));
    this.scrollFocus.scheduleMeasure();
  }

  private onTriggerClick = (): void => {
    if ((this.trigger as HTMLElement & { disabled?: boolean })?.disabled || this.blocked) return;
    this.hoverIntent.cancel();
    if (!this.open && performance.now() - this.dismissedAt < 300) return;
    if (this.open && this.openedByHover) {
      this.openedByHover = false;
      return;
    }
    this.toggle();
  };

  private syncTriggerAria(): void {
    if (!this.trigger) return;
    if (this.interactive && !this.openOnHover && !this.isMobileDrawer) {
      this.trigger.setAttribute("aria-haspopup", "dialog");
    } else {
      this.trigger.removeAttribute("aria-haspopup");
    }
    if (this.interactive) {
      this.trigger.setAttribute("aria-expanded", this.open ? "true" : "false");
    } else {
      this.trigger.removeAttribute("aria-expanded");
    }
  }

  private onPanelBeforeToggle(e: ToggleEvent): void {
    if (e.newState === "closed") {
      this.focusWasInside = this.focusInPanel();
    }
  }

  private onPanelToggle(e: ToggleEvent): void {
    const nowOpen = e.newState === "open";
    // Ignore stale closed toggle tasks queued when changing the popover attribute while reopening live.
    if (!nowOpen && this.panel?.matches(":popover-open")) return;
    if (nowOpen !== this.open) {
      if (!nowOpen) this.dismissedAt = performance.now();
      this.open = nowOpen;
    }
  }

  private onTriggerEnter = (e: PointerEvent): void => {
    this.hoverIntent.onTriggerEnter(e);
  };

  private onTriggerLeave = (e: PointerEvent): void => {
    this.hoverIntent.onTriggerLeave(e);
  };

  private onPanelEnter = (): void => {
    this.hoverIntent.onSurfaceEnter();
  };

  private onPanelLeave = (e: PointerEvent): void => {
    this.hoverIntent.onSurfaceLeave(e);
  };

  private onPanelFocusIn = (): void => {
    this.hoverIntent.notifyFocusIn();
  };

  private onPanelFocusOut = (e: FocusEvent): void => {
    if (!this.open || !this.openedByHover || !this.openOnHover || !this.usePopoverPanel) return;
    const next = e.relatedTarget as Node | null;
    if (
      next &&
      ((this.panel && composedContains(this.panel, next)) ||
        (composedContains(this, next) && !(this.trigger && composedContains(this.trigger, next))))
    ) {
      return;
    }
    queueMicrotask(() => {
      if (!this.isConnected || !this.open || !this.openedByHover) return;
      if (this.focusInPanel() || this.hoverIntent.isPointerInside) return;
      this.open = false;
    });
  };

  private onAction(action: "primary" | "secondary"): void {
    const ev = new CustomEvent("lustrous-action", {
      detail: { action },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) {
      this.open = false;
    }
  }

  private onDrawerCloseRequest(e: CustomEvent<{ reason: string }>): void {
    if (e.target !== e.currentTarget) return;
    const ev = new CustomEvent("lustrous-close-request", {
      detail: e.detail,
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (!this.dispatchEvent(ev)) e.preventDefault();
  }

  private onDrawerToggle(e: CustomEvent<{ open: boolean }>): void {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (e.detail.open !== this.open) {
      if (!e.detail.open) this.dismissedAt = performance.now();
      this.open = e.detail.open;
    }
  }

  private onDrawerOpenChangeComplete(e: CustomEvent<{ open: boolean }>): void {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (!e.detail.open && !(this.open && !this.blocked)) {
      this.keepingDrawerMounted = false;
    }
  }

  private resolvedAlignOffset(): FloatingOptions["alignOffset"] {
    const extra = this.alignOffset;
    if (!this.arrow || this.align === "center") return extra;
    return ({ side, anchor }) => {
      const half = (side === "top" || side === "bottom" ? anchor.width : anchor.height) / 2;
      return (this.align === "start" ? half : -half) + extra;
    };
  }

  private resolvedOriginPadding(): number | undefined {
    if (!this.arrow) return undefined;
    return this.align === "center" ? undefined : 0;
  }

  private onPlaced(p: {
    x: number;
    y: number;
    side: "top" | "bottom" | "left" | "right";
    anchor: DOMRect;
    rtl: boolean;
    width: number;
    height: number;
  }): void {
    const panel = this.panel;
    if (panel.dataset.side !== p.side) panel.dataset.side = p.side;
    if (!this.arrow) {
      if (panel.dataset.corner !== undefined) delete panel.dataset.corner;
      panel.style.removeProperty("--_lustrous-arrow");
      return;
    }
    const w = p.width;
    const h = p.height;
    if (this.align === "center") {
      if (panel.dataset.corner !== undefined) delete panel.dataset.corner;
      const nextArrow =
        p.side === "top" || p.side === "bottom"
          ? `${Math.round(Math.min(Math.max(p.anchor.left + p.anchor.width / 2 - p.x - 13, 20), w - 46))}px`
          : `${Math.round(Math.min(Math.max(p.anchor.top + p.anchor.height / 2 - p.y - 10.5, 20), h - 41))}px`;
      if (panel.style.getPropertyValue("--_lustrous-arrow") !== nextArrow) {
        panel.style.setProperty("--_lustrous-arrow", nextArrow);
      }
      return;
    }
    panel.style.removeProperty("--_lustrous-arrow");
    const startIsLeft = !p.rtl;
    const atStart = this.align === "start";
    if (p.side === "top" || p.side === "bottom") {
      const left = atStart === startIsLeft;
      const corner = `${p.side === "bottom" ? "top" : "bottom"}-${left ? "left" : "right"}`;
      if (panel.dataset.corner !== corner) panel.dataset.corner = corner;
    } else {
      panel.dataset.corner = `${atStart ? "top" : "bottom"}-${p.side === "right" ? "left" : "right"}`;
    }
  }

  private startAutoPosition(panel: HTMLDivElement): void {
    this.cleanupPosition?.();
    this.cleanupPosition = autoPosition(
      this.anchor ?? this.trigger ?? this,
      panel,
      () => ({
        side: this.side,
        align: this.align,
        offset: this.resolvedOffset,
        alignOffset: this.resolvedAlignOffset(),
        originPadding: this.resolvedOriginPadding(),
        ...(this.collisionPadding !== undefined ? { padding: this.collisionPadding } : {}),
      }),
      (placement) => this.onPlaced(placement),
    );
  }

  private focusInitialTarget(panel: HTMLDivElement): void {
    const gen = ++this.openFocusGen;
    this.pendingOpenFocus = undefined;
    const assigned = this.contentSlot?.assignedElements({ flatten: true }) ?? [];
    const actions = panel.querySelectorAll<HTMLElement>("[part=actions]");
    const closeBtns = panel.querySelectorAll<HTMLElement>("[part=close-button]");
    const target = firstFocusable(assigned) ?? firstFocusable(actions) ?? firstFocusable(closeBtns);

    if (target) {
      target.focus({ preventScroll: true });
      if (this.focusInPanel()) return;
    }

    // Move focus onto the panel synchronously before syncModalLock() marks the trigger subtree inert.
    panel.focus({ preventScroll: true });

    if (
      !isServer &&
      target &&
      "updateComplete" in target &&
      typeof (target as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete?.then === "function"
    ) {
      const done = Promise.resolve((target as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete)
        .catch(() => {})
        .then(() => {
          if (this.pendingOpenFocus === done) this.pendingOpenFocus = undefined;
          if (
            gen !== this.openFocusGen ||
            !this.open ||
            !this.isConnected ||
            !target.isConnected ||
            !this.panel?.matches(":popover-open")
          ) {
            return;
          }
          const active = LustrousPopover.deepActive();
          if (!this.focusInPanel() || active === panel) {
            target.focus({ preventScroll: true });
          }
        });
      this.pendingOpenFocus = done;
    }
  }

  private restoreTriggerFocus(): void {
    const trigger = this.trigger ?? this.resolveAssignedTrigger();
    if (!trigger || !trigger.isConnected) return;
    trigger.focus();
    const active = LustrousPopover.deepActive();
    if (
      !isServer &&
      !composedContains(trigger, active) &&
      "updateComplete" in trigger &&
      typeof (trigger as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete?.then === "function"
    ) {
      const gen = this.openFocusGen;
      void Promise.resolve((trigger as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete)
        .catch(() => {})
        .then(() => {
          if (gen !== this.openFocusGen || this.open || !this.isConnected || !trigger.isConnected) return;
          trigger.focus();
        });
    }
  }

  private openPopoverPanel(): void {
    const panel = this.panel;
    if (!panel) return;
    if (!this.trigger) this.onTriggerSlotChange();
    const mode = this.popoverMode;
    const wasOpen = panel.matches(":popover-open");
    if (!wasOpen) {
      panel.showPopover?.();
      this.lastPopoverMode = mode;
      if (mode === "manual") this.addManualDismiss();
    }
    this.startAutoPosition(panel);
    this.scrollFocus.scheduleMeasure();
    if (!wasOpen && this.moveFocusOnOpen) {
      this.focusInitialTarget(panel);
    }
    this.syncModalLock();
  }

  private closePopoverPanel(restoreFocus = false): void {
    ++this.openFocusGen;
    this.pendingOpenFocus = undefined;
    this.openedByHover = false;
    this.hoverIntent.reset();
    this.lastPopoverMode = undefined;
    this.removeManualDismiss();
    this.releaseModalLock();
    this.cleanupPosition?.();
    this.cleanupPosition = undefined;
    const focusInside = this.focusWasInside || this.focusInPanel();
    this.focusWasInside = false;
    if (this.panel?.matches(":popover-open")) this.panel.hidePopover?.();
    if (restoreFocus && focusInside && this.interactive) this.restoreTriggerFocus();
  }

  protected override async getUpdateComplete(): Promise<boolean> {
    const result = await super.getUpdateComplete();
    if (this.pendingOpenFocus) {
      await this.pendingOpenFocus;
    }
    return result;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("interactive") || changed.has("openOnHover")) {
      this.syncTriggerAria();
    }

    if (changed.has("open")) {
      if (!this.open && changed.get("open") === true) {
        // Capture before render() unmounts the panel body (which would drop focus to document.body).
        this.focusWasInside = this.focusWasInside || this.focusInPanel();
      }
      this.shortcutScope.setActive(this.open);
    }
    if (!this.isMobileDrawer) {
      this.keepingDrawerMounted = false;
    } else if (this.open && !this.blocked) {
      this.keepingDrawerMounted = true;
    } else if (changed.has("open") && changed.get("open") === true) {
      this.keepingDrawerMounted = true;
    } else if (this.blocked && !this.open) {
      this.keepingDrawerMounted = false;
    }
    if (changed.has("maxHeight")) {
      setHostVar(this, "--_lustrous-popover-max-height", this.maxHeight || undefined);
    }
    if (changed.has("padding")) {
      const pad = this.padding;
      setHostVar(
        this,
        "--_lustrous-popover-padding",
        pad ? (pad === "none" || pad === "0" ? "0px" : `var(--lustrous-space-${pad})`) : undefined,
      );
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const mobileDrawerActive = this.isMobileDrawer;
    if (mobileDrawerActive !== this.wasMobileDrawer) {
      this.wasMobileDrawer = mobileDrawerActive;
      this.syncTriggerAria();
      if (mobileDrawerActive) {
        this.closePopoverPanel(false);
      } else if (this.open && !this.blocked) {
        this.openPopoverPanel();
      }
    }

    const panel = this.panel;
    const popoverMode = this.popoverMode;

    if (changed.has("interactive") || changed.has("openOnHover")) {
      this.syncTriggerAria();
    }

    if (changed.has("open")) {
      if (this.open && this.blocked) {
        this.open = false;
        return;
      }
      this.syncTriggerAria();
      if (this.open && this.usePopoverPanel) {
        this.openPopoverPanel();
      } else {
        this.closePopoverPanel(!this.open);
      }
      if (changed.get("open") !== undefined) {
        this.dispatchEvent(
          new CustomEvent("lustrous-toggle", { detail: { open: this.open }, bubbles: false, composed: false }),
        );
      }
      return;
    }

    if (
      this.open &&
      this.isConnected &&
      this.usePopoverPanel &&
      panel &&
      this.lastPopoverMode !== undefined &&
      this.lastPopoverMode !== popoverMode
    ) {
      if (!panel.matches(":popover-open")) {
        try {
          panel.showPopover?.();
        } catch {
          /* noop */
        }
      }
      this.focusWasInside = false;
      this.removeManualDismiss();
      if (panel.matches(":popover-open")) {
        if (popoverMode === "manual") this.addManualDismiss();
        this.startAutoPosition(panel);
      }
      this.syncTriggerAria();
      this.syncModalLock();
    }
    this.lastPopoverMode = panel && this.open && this.usePopoverPanel ? popoverMode : undefined;

    if ((changed.has("closeLabel") || changed.has("openOnHover") || changed.has("interactive")) && this.usePopoverPanel) {
      this.syncTriggerAria();
      this.syncModalLock();
    }
    if (
      this.open &&
      this.usePopoverPanel &&
      (changed.has("arrow") || changed.has("side") || changed.has("align") || changed.has("offset") || changed.has("anchor"))
    ) {
      this.startAutoPosition(panel);
    }
  }

  private panelLabel(): { label?: string; labelledby?: string } {
    if (this.label) return { label: this.label };
    if (this.heading) return { labelledby: `${this.panelId}-heading` };
    return { label: this.triggerName || "Popover" };
  }

  private renderActions(): TemplateResult | typeof nothing {
    if (!this.primaryAction && !this.secondaryAction) return nothing;
    return html`<div part="actions" class="actions">
      ${this.secondaryAction
        ? html`<lustrous-button size="s" variant="on-surface" @click=${() => this.onAction("secondary")}
            >${this.secondaryAction}</lustrous-button
          >`
        : nothing}
      ${this.primaryAction
        ? html`<lustrous-button size="s" variant="accent" @click=${() => this.onAction("primary")}
            >${this.primaryAction}</lustrous-button
          >`
        : nothing}
    </div>`;
  }

  private renderBodyContent(includeCloseButton: boolean): TemplateResult {
    const showHeader = Boolean(this.heading) || includeCloseButton;
    return html`${showHeader
        ? html`<div class="header">
            ${this.heading
              ? html`<div class="heading" id="${this.panelId}-heading">${this.heading}</div>`
              : html`<span class="spacer"></span>`}
            ${includeCloseButton
              ? html`<lustrous-icon-button
                  part="close-button"
                  class="close-btn"
                  icon="close"
                  size="xs"
                  variant="on-surface"
                  aria-label=${this.closeLabel}
                  @click=${() => this.hide()}
                ></lustrous-icon-button>`
              : nothing}
          </div>`
        : nothing}
      ${this.content ? html`<div class="body">${this.content}</div>` : nothing}
      <slot name="content" @slotchange=${this.onContentSlotChange}></slot>
      ${this.renderActions()}`;
  }

  private renderArrow(): TemplateResult | typeof nothing {
    if (!this.arrow) return nothing;
    const vertical =
      this.side === "left" ||
      this.side === "right" ||
      this.side === "inline-start" ||
      this.side === "inline-end";
    if (vertical) return html`${ARROW_WALL}`;
    return html`${this.align === "center" ? ARROW_CENTER : ARROW_CORNER}`;
  }

  protected override render() {
    const { label, labelledby } = this.panelLabel();
    const interactive = this.interactive;
    const drawerLabel = this.label || this.heading || this.triggerName || "Options";
    return html`<span class="trigger-wrap" @pointerenter=${this.onTriggerEnter} @pointerleave=${this.onTriggerLeave}>
        <slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
        <slot @slotchange=${this.onTriggerSlotChange}></slot>
      </span>
      <div
        part="panel"
        class="panel ${interactive ? "" : "non-interactive"}"
        id=${this.panelId}
        popover=${this.popoverMode}
        role=${interactive ? "dialog" : nothing}
        tabindex=${interactive ? "-1" : nothing}
        ?inert=${!interactive}
        data-lustrous-shortcut-scope=""
        aria-hidden=${interactive ? nothing : "true"}
        aria-modal=${interactive && this.isModal ? "true" : nothing}
        aria-label=${interactive ? (label ?? nothing) : nothing}
        aria-labelledby=${interactive ? (labelledby ?? nothing) : nothing}
        @beforetoggle=${this.onPanelBeforeToggle}
        @toggle=${this.onPanelToggle}
        @keydown=${this.onPanelKeyDown}
        @focusin=${this.onPanelFocusIn}
        @focusout=${this.onPanelFocusOut}
        @pointerenter=${this.onPanelEnter}
        @pointerleave=${this.onPanelLeave}
      >
        ${this.isMobileDrawer || !this.open
          ? nothing
          : html`${this.renderArrow()}<div
              class="scroll"
              tabindex=${interactive ? this.scrollFocus.tabIndex("scroll") : nothing}
            >${this.renderBodyContent(this.isModal)}</div>`}
      </div>
      ${this.isMobileDrawer && ((this.open && !this.blocked) || this.keepingDrawerMounted)
        ? html`<lustrous-bottom-sheet
            .open=${this.open && !this.blocked}
            .returnFocus=${this.trigger}
            label=${drawerLabel}
            @lustrous-close-request=${this.onDrawerCloseRequest}
            @lustrous-toggle=${this.onDrawerToggle}
            @lustrous-open-change-complete=${this.onDrawerOpenChangeComplete}
          >
            ${this.renderBodyContent(false)}
          </lustrous-bottom-sheet>`
        : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-popover": LustrousPopover;
  }
  interface HTMLElementEventMap {
    "lustrous-action": LustrousPopoverActionEvent;
  }
}
