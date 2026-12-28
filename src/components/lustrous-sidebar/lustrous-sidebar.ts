import {
  css,
  html,
  isServer,
  nothing,
  unsafeCSS,
  type CSSResult,
  type LitElement,
  type PropertyValues,
  type TemplateResult,
} from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { lustrousSrOnly } from "../../internal/a11y.js";
import { estimateProseDirection, renderIsolatedTechnicalTokens, resolveDirection } from "../../internal/bidi.js";
import { composedContains } from "../../internal/floating.js";
import { prefersReducedMotion } from "../../internal/motion.js";
import { observeResize } from "../../internal/resize-observer.js";
import { resolveDimension, setHostVar } from "../../internal/style-gen.js";
import { resolveLinkRel, sanitizeHref } from "../../internal/url.js";
import "../../theme/events.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousMediaController } from "../../theme/media.js";
import { LustrousShortcutController } from "../../theme/shortcuts.js";
import {
  lustrousBase,
  lustrousFocusRing,
  lustrousSelectionIndicator,
  lustrousStateLayer,
  lustrousType,
} from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import "../lustrous-badge/lustrous-badge.js";
import type { LustrousBadgeSize, LustrousBadgeVariant } from "../lustrous-badge/lustrous-badge.js";
import "../lustrous-badge-indicator/lustrous-badge-indicator.js";
import { LustrousButtonBase, lustrousButtonStyles } from "../lustrous-button/button-base.js";
import { lustrousChevronStyles, renderChevron } from "../lustrous-chevron-icon/lustrous-chevron-icon.js";
import "../lustrous-icon-button/lustrous-icon-button.js";
import type { LustrousIconButton } from "../lustrous-icon-button/lustrous-icon-button.js";
import { arrowBack } from "../../icons/arrowBack.js";
import { bolt } from "../../icons/bolt.js";
import { close } from "../../icons/close.js";
import { flag } from "../../icons/flag.js";
import { menu } from "../../icons/menu.js";
import { moreVert } from "../../icons/moreVert.js";
import { pin } from "../../icons/pin.js";
import { sideNav } from "../../icons/sideNav.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ arrowBack, bolt, close, flag, menu, moreVert, pin, sideNav });
import "../lustrous-menu/lustrous-menu.js";
import type { LustrousMenu, LustrousMenuItem } from "../lustrous-menu/lustrous-menu.js";
import { LustrousModal } from "../lustrous-modal/lustrous-modal.js";
import { reconnectProseScopes } from "../../internal/prose-scope.js";
import "../lustrous-scrollable-box/lustrous-scrollable-box.js";
import {
  LUSTROUS_STICKY_START_ATTR,
  LUSTROUS_STICKY_START_EVENT,
  notifyStickyStart,
  type LustrousScrollableBox,
} from "../lustrous-scrollable-box/lustrous-scrollable-box.js";
import "../lustrous-spinner/lustrous-spinner.js";
import "../lustrous-tooltip/lustrous-tooltip.js";
import type { LustrousTooltip } from "../lustrous-tooltip/lustrous-tooltip.js";

const EASE = unsafeCSS("var(--lustrous-duration-medium300) var(--lustrous-easing-standard)");
const SIDEBAR_SCRIM_SIZE = 16;

export type LustrousSidebarDensity = "default" | "compact-panel" | "mobile";
export type LustrousSidebarSurfaceTone = "surface" | "surface-bright";
export type LustrousSidebarDismissVariant = "trailing-close" | "leading-back" | "leading-menu";
export type LustrousSidebarIconButtonVariant = "on-surface" | "on-surface-variant" | "tonal";
export type LustrousSidebarBadgePlacement = "trailing" | "inline";
export type LustrousSidebarAs = "aside" | "div";
export type LustrousSidebarItemAs = "button" | "div";
export type LustrousSidebarCollapseVisibility = "expanded" | "collapsed";

/** Structural target registered with an owning `<lustrous-sidebar>`. */
export interface LustrousSidebarPartTarget {
  sidebarCollapsed: boolean;
  sidebarDensity: LustrousSidebarDensity;
  sidebarSurfaceTone: LustrousSidebarSurfaceTone;
  sidebarLandmarkRoot: boolean;
}

/** Resolves the live `<slot>` owned by `host.renderRoot` for a `slotchange` event. */
function resolveLiveSlot(host: LitElement, event: Event, selector: string): HTMLSlotElement | null {
  const current = event.currentTarget;
  if (current instanceof HTMLSlotElement && current.isConnected && current.getRootNode() === host.renderRoot) {
    return current;
  }
  const live = host.renderRoot.querySelector(selector);
  return live instanceof HTMLSlotElement && live.isConnected && live.getRootNode() === host.renderRoot ? live : null;
}

function isMeaningfulSlotNode(node: Node): boolean {
  return (
    node.nodeType === Node.ELEMENT_NODE ||
    (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim().length > 0)
  );
}

/** True when `slot` projects at least one external element or non-whitespace text node. */
function hasAssignedSlotNodes(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((n) => isMeaningfulSlotNode(n) && !slot.contains(n));
}

/**
 * Checks whether named `slotName` on `host` carries real projected content.
 * Uses the live shadow `<slot>` when mounted; otherwise inspects direct light-DOM
 * candidates and flattens forwarded `HTMLSlotElement` wrappers so empty forwarding
 * slots are never treated as populated. Must not be called during `render()`.
 */
function hasSlottedContent(host: LitElement, slotName: string, elementsOnly = false): boolean {
  if (isServer) return false;
  const live = host.renderRoot.querySelector(`slot[name="${slotName}"]`);
  if (live instanceof HTMLSlotElement && live.isConnected && live.getRootNode() === host.renderRoot) {
    return elementsOnly
      ? live.assignedElements({ flatten: true }).some((el) => !live.contains(el))
      : hasAssignedSlotNodes(live);
  }
  for (const child of host.children) {
    if (child.getAttribute("slot") !== slotName) continue;
    if (child instanceof HTMLSlotElement) {
      const matched = elementsOnly
        ? child.assignedElements({ flatten: true }).some((el) => !(el instanceof HTMLSlotElement))
        : child
            .assignedNodes({ flatten: true })
            .some((n) => !(n instanceof HTMLSlotElement) && isMeaningfulSlotNode(n));
      if (matched) return true;
    } else {
      return true;
    }
  }
  return false;
}

const UNRENDERED_SCROLL_HOST_TAGS = new Set(["LUSTROUS-SIDEBAR-SCROLL-AREA", "LUSTROUS-SCROLLABLE-BOX"]);

function flatParent(node: Node, strict = false): Node | null {
  if (node instanceof Element && node.assignedSlot) return node.assignedSlot;
  const parent = node.parentNode;
  if (!parent) return null;
  if (strict && parent instanceof Element && parent.shadowRoot) {
    const isUnassignedNamedSlot = node instanceof Element && Boolean(node.getAttribute("slot"));
    const allowUnrenderedScrollHost =
      !isUnassignedNamedSlot &&
      UNRENDERED_SCROLL_HOST_TAGS.has(parent.tagName) &&
      (parent.shadowRoot.childNodes?.length ?? 0) === 0;
    if (!allowUnrenderedScrollHost) return null;
  }
  return parent instanceof ShadowRoot ? parent.host : parent;
}

function isScrollAreaInternalBox(el: HTMLElement): boolean {
  const root = el.getRootNode();
  return root instanceof ShadowRoot && root.host instanceof LustrousSidebarScrollArea;
}

function findEnclosingSidebar(start: Node): LustrousSidebar | undefined {
  let n: Node | null = flatParent(start);
  while (n) {
    if (n instanceof LustrousSidebar) return n;
    n = flatParent(n);
  }
  return undefined;
}

function findEnclosingScrollArea(start: Node): LustrousSidebarScrollArea | undefined {
  let n: Node | null = flatParent(start, true);
  while (n) {
    if (n instanceof LustrousSidebarScrollArea) return n;
    if (n instanceof HTMLElement && n.tagName === "LUSTROUS-SCROLLABLE-BOX" && !isScrollAreaInternalBox(n)) {
      return undefined;
    }
    n = flatParent(n, true);
  }
  return undefined;
}

function findEnclosingScrollBox(start: Node): HTMLElement | undefined {
  let n: Node | null = flatParent(start, true);
  while (n) {
    if (n instanceof HTMLElement && n.tagName === "LUSTROUS-SCROLLABLE-BOX") return n;
    if (n instanceof LustrousSidebarScrollArea) return undefined;
    n = flatParent(n, true);
  }
  return undefined;
}

function resetSidebarPart(part: LustrousSidebarPartTarget): void {
  part.sidebarCollapsed = false;
  part.sidebarDensity = "default";
  part.sidebarSurfaceTone = "surface-bright";
  part.sidebarLandmarkRoot = true;
}

/** Isolates non-empty plain-string message copy in a `<bdi>` matching its estimated prose direction. */
function isolateMessageText(text: string): TemplateResult | string {
  if (!text) return "";
  return html`<bdi dir=${resolveDirection(estimateProseDirection(text))}>${text}</bdi>`;
}

/** Clamps to `maxLength` UTF-16 code units without keeping half of a surrogate pair. */
function clampToMaxLength(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  if (maxLength <= 0) return "";
  const lastKeptUnit = value.charCodeAt(maxLength - 1);
  const endsOnHighSurrogate = lastKeptUnit >= 0xd800 && lastKeptUnit <= 0xdbff;
  return value.slice(0, endsOnHighSurrogate ? maxLength - 1 : maxLength);
}

/**
 * Base class for sub-elements inside `<lustrous-sidebar>`. Registers with the nearest
 * `<lustrous-sidebar>` ancestor and reflects `data-sidebar-collapsed`, `data-sidebar-density`,
 * and `data-sidebar-tone` so styles and ARIA states synchronize without an external provider.
 */
export class LustrousSidebarPart extends LustrousElement implements LustrousSidebarPartTarget {
  @property({ type: Boolean, reflect: true, attribute: "data-sidebar-collapsed" }) sidebarCollapsed = false;
  @property({ reflect: true, attribute: "data-sidebar-density" }) sidebarDensity: LustrousSidebarDensity = "default";
  @property({ reflect: true, attribute: "data-sidebar-tone" }) sidebarSurfaceTone: LustrousSidebarSurfaceTone =
    "surface-bright";
  @property({ attribute: false }) sidebarLandmarkRoot = true;

  protected sidebar?: LustrousSidebar;
  protected readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);
  protected hasHydrated = false;
  protected readonly shellMobile = new LustrousMediaController(this, "shellMobile");

  /** True when mobile-shell geometry applies (`density="mobile"`, or responsive `<= 959.98px` under default density). */
  protected get effectiveMobile(): boolean {
    if (this.sidebarDensity === "mobile") return true;
    if (this.sidebarDensity === "compact-panel") return false;
    return this.shellMobile.matches;
  }

  /** True when `"compact-panel"` density is active. */
  protected get effectiveCompactPanel(): boolean {
    return this.sidebarDensity === "compact-panel";
  }

  protected syncSidebarRegistration(): void {
    const nextSidebar = findEnclosingSidebar(this);
    if (this.sidebar && this.sidebar !== nextSidebar) {
      this.sidebar.unregisterPart(this);
    }
    this.sidebar = nextSidebar;
    if (this.sidebar) {
      this.sidebar.registerPart(this);
    } else {
      resetSidebarPart(this);
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.arrivedWithShadowRoot || this.hasHydrated) {
      this.syncSidebarRegistration();
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.hasHydrated = true;
    if (this.arrivedWithShadowRoot && this.isConnected) {
      this.syncSidebarRegistration();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.sidebar?.unregisterPart(this);
    this.sidebar = undefined;
  }
}

/**
 * `<lustrous-sidebar>` — Collapsible application navigation shell (`272px` ↔ `56px`).
 *
 * Exposes a `complementary` landmark (`as="aside"` default; set `as="div"` to suppress landmark
 * semantics) and coordinates collapsed state, density, and surface tone across
 * `<lustrous-sidebar-header>`, `<lustrous-sidebar-nav>`, `<lustrous-sidebar-group>`,
 * `<lustrous-sidebar-collapse>`, `<lustrous-sidebar-icon-button>`, `<lustrous-sidebar-scroll-area>`,
 * `<lustrous-sidebar-section>`, `<lustrous-sidebar-item>`, `<lustrous-sidebar-message>`,
 * and `<lustrous-sidebar-footer>`.
 *
 * @slot - Sidebar composition parts (`header`, `nav`, `footer`).
 * @fires lustrous-change - `CustomEvent<{ collapsed: boolean }>` (cancelable) when collapse state is toggled.
 */
@customElement("lustrous-sidebar")
export class LustrousSidebar extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        box-sizing: border-box;
        width: var(--_lustrous-sidebar-width, 272px);
        height: 100%;
        min-height: 0;
        overflow: hidden;
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        border-inline-end: 1px solid var(--lustrous-color-outline-variant);
        transition: width ${EASE};
      }
      :host([surface-tone="surface"]) {
        background-color: var(--lustrous-color-surface);
      }
      :host([density="compact-panel"]) {
        width: var(--_lustrous-sidebar-width, 100%);
        max-width: 100%;
        --_lustrous-compact-s-min-target: 0px;
      }
      :host([collapsed]) {
        width: var(--_lustrous-sidebar-collapsed-width, 56px);
        background-color: var(--lustrous-color-surface);
      }
      :host([density="compact-panel"][collapsed]) {
        width: var(--_lustrous-sidebar-collapsed-width, 56px);
      }
      :host([density="mobile"]) {
        min-width: 100%;
        max-width: 100%;
      }
      @media (prefers-reduced-motion: reduce) {
        :host {
          transition: none;
        }
      }
      @media ${unsafeCSS(breakpoints.shellMobile)} {
        :host(:not([density="compact-panel"]):not([density="mobile"])) {
          min-width: 100%;
          max-width: 100%;
        }
      }
      @media (forced-colors: active) {
        :host {
          border-inline-end: 1px solid CanvasText;
        }
      }
    `,
  ];

  @property({ type: Boolean, reflect: true }) collapsed = false;
  /** Layout density preset: `default`, `compact-panel` (full-width dense panel), or `mobile` (pins mobile geometry at any viewport width). @default "default" */
  @property({ reflect: true }) density: LustrousSidebarDensity = "default";
  /** Background surface tone when expanded (`surface-bright` default or `surface`). @default "surface-bright" */
  @property({ reflect: true, attribute: "surface-tone" }) surfaceTone: LustrousSidebarSurfaceTone = "surface-bright";
  /** Host landmark semantics: `"aside"` exposes a `complementary` landmark (default); `"div"` clears landmark role and label. @default "aside" */
  @property({ reflect: true }) as: LustrousSidebarAs = "aside";
  @property() width?: string | number;
  @property({ attribute: "collapsed-width" }) collapsedWidth?: string | number;
  @property() label = "Sidebar navigation";

  private readonly parts = new Set<LustrousSidebarPartTarget>();
  private readonly internals: ElementInternals | undefined =
    typeof this.attachInternals === "function" ? this.attachInternals() : undefined;

  /** @internal */
  registerPart(part: LustrousSidebarPartTarget): void {
    this.parts.add(part);
    part.sidebarCollapsed = this.collapsed;
    part.sidebarDensity = this.density;
    part.sidebarSurfaceTone = this.surfaceTone;
    part.sidebarLandmarkRoot = this.as === "aside";
  }

  /** @internal */
  unregisterPart(part: LustrousSidebarPartTarget): void {
    this.parts.delete(part);
  }

  toggle(force?: boolean): void {
    const next = force ?? !this.collapsed;
    if (next === this.collapsed) return;
    const ev = new CustomEvent("lustrous-change", {
      detail: { collapsed: next },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (!this.dispatchEvent(ev)) return;
    if (next) {
      const drawerReq = new CustomEvent("lustrous-sidebar-collapse-request", {
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      if (!this.dispatchEvent(drawerReq)) return;
    }
    this.collapsed = next;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("width")) {
      setHostVar(this, "--_lustrous-sidebar-width", resolveDimension(this.width, "x"));
    }
    if (changed.has("collapsedWidth")) {
      setHostVar(this, "--_lustrous-sidebar-collapsed-width", resolveDimension(this.collapsedWidth, "x"));
    }
    if (changed.has("collapsed")) {
      for (const p of this.parts) p.sidebarCollapsed = this.collapsed;
    }
    if (changed.has("density")) {
      for (const p of this.parts) p.sidebarDensity = this.density;
    }
    if (changed.has("surfaceTone")) {
      for (const p of this.parts) p.sidebarSurfaceTone = this.surfaceTone;
    }
    if (changed.has("as")) {
      const isLandmark = this.as === "aside";
      for (const p of this.parts) p.sidebarLandmarkRoot = isLandmark;
    }
    if (this.internals) {
      if (this.as === "aside") {
        this.internals.role = "complementary";
        this.internals.ariaLabel = this.label || null;
      } else {
        this.internals.role = null;
        this.internals.ariaLabel = null;
      }
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}

/**
 * `<lustrous-sidebar-collapse>` — Vertically collapses a sidebar block to `0px`
 * (`grid-template-rows: 0fr`, including child margins), fades it out, and marks
 * its inner wrapper `inert` and `aria-hidden="true"` outside its target sidebar
 * state (`expanded` or `collapsed`) so neighboring rail items stack without gaps.
 *
 * @slot - Sidebar content shown only in the target `visible-when` state.
 */
@customElement("lustrous-sidebar-collapse")
export class LustrousSidebarCollapse extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        flex-shrink: 0;
        grid-template-rows: 1fr;
        opacity: 1;
        pointer-events: auto;
        visibility: inherit;
        transition:
          grid-template-rows var(--lustrous-duration-medium300) var(--lustrous-easing-standard),
          opacity var(--lustrous-motion-fade),
          visibility 0s 0s;
      }
      :host([data-sidebar-collapsed]:not([visible-when="collapsed"])),
      :host([visible-when="collapsed"]:not([data-sidebar-collapsed])) {
        grid-template-rows: 0fr;
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
        transition:
          grid-template-rows var(--lustrous-duration-medium300) var(--lustrous-easing-standard),
          opacity var(--lustrous-motion-fade),
          visibility 0s var(--lustrous-duration-short150);
      }
      .inner {
        min-height: 0;
        overflow: clip;
      }
      @media (prefers-reduced-motion: reduce) {
        :host,
        :host([data-sidebar-collapsed]:not([visible-when="collapsed"])),
        :host([visible-when="collapsed"]:not([data-sidebar-collapsed])) {
          transition: none;
        }
      }
    `,
  ];

  /** Which sidebar state reveals the slotted block (`"expanded"` or `"collapsed"`). @default "expanded" */
  @property({ reflect: true, attribute: "visible-when" }) visibleWhen: LustrousSidebarCollapseVisibility = "expanded";

  protected override render() {
    const isVisible = this.visibleWhen === "collapsed" ? this.sidebarCollapsed : !this.sidebarCollapsed;
    return html`<div class="inner" ?inert=${!isVisible} aria-hidden=${isVisible ? nothing : "true"}><slot></slot></div>`;
  }
}

/**
 * `<lustrous-sidebar-icon-button>` — Circular icon-only button scoped to sidebar chrome
 * (header actions, dismiss toggles, collapsed rail controls, and footer utilities).
 *
 * Adapts automatically to the enclosing `<lustrous-sidebar>`:
 * - Collapsed rail: `32×32px` with a `20px` (`"s"`) icon (`-4px` badge inset).
 * - Expanded desktop / `compact-panel`: `36×36px` with a `20px` (`"s"`) icon (`-4px` badge inset).
 * - Expanded mobile shell: `48×48px` with a `24px` (`"m"`) icon (`2px` badge inset).
 *
 * **`aria-label` is required** because there is no visible text.
 *
 * @csspart button - The native `<button>` or `<a>` element.
 * @csspart badge - The unread dot (`lustrous-badge-indicator`), when `badge` is set.
 */
@customElement("lustrous-sidebar-icon-button")
export class LustrousSidebarIconButton extends LustrousButtonBase implements LustrousSidebarPartTarget {
  static override styles = [
    ...lustrousButtonStyles,
    css`
      :host {
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        --_badge-offset: -4px;
      }
      :host([data-sidebar-density="compact-panel"]:not([data-sidebar-collapsed])) {
        width: 36px;
        height: 36px;
        --_badge-offset: -4px;
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed])) {
        width: 48px;
        height: 48px;
        --_badge-offset: 2px;
      }
      @media ${unsafeCSS(breakpoints.shellMobile)} {
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed])) {
          width: 48px;
          height: 48px;
          --_badge-offset: 2px;
        }
      }
      :host([data-sidebar-collapsed]) {
        width: 32px;
        height: 32px;
        --_badge-offset: -4px;
      }
      .btn {
        width: 100%;
        height: 100%;
        padding: 0;
        gap: 0;
        border-radius: var(--lustrous-radius-full);
      }
      /* Keeps the collapsed trailing header toggle transparent until hovered or focused. */
      :host([data-collapsed-expand-hidden]) .btn.btn:not(.disabled):not(.aria-disabled),
      :host([data-collapsed-expand-hidden]) .btn.btn {
        color: transparent;
        forced-color-adjust: none;
      }
      :host([data-collapsed-expand-hidden]) .btn.btn::before {
        border-color: transparent;
      }
      .badge {
        position: absolute;
        z-index: 1;
        top: var(--_badge-offset);
        inset-inline-end: var(--_badge-offset);
      }
      @media (forced-colors: active) {
        :host([data-collapsed-expand-hidden]) .btn.btn:not(.disabled):not(.aria-disabled),
        :host([data-collapsed-expand-hidden]) .btn.btn {
          color: transparent;
          forced-color-adjust: none;
        }
        :host([data-collapsed-expand-hidden]) .btn.btn::before {
          border-color: transparent;
        }
      }
    `,
  ];

  /** Visual variant. @default "on-surface" */
  @property({ reflect: true }) variant: LustrousSidebarIconButtonVariant = "on-surface";
  /** Icon name rendered inside the button. @default "bolt" */
  @property({ reflect: true }) icon: LustrousIconName = "bolt";
  /** Secondary hierarchy: softens the icon with `--lustrous-text-muted`. */
  @property({ type: Boolean, reflect: true }) muted = false;
  /** Show a decorative unread dot at the top inline-end corner (include state in `aria-label`). */
  @property({ type: Boolean, reflect: true }) badge = false;
  /** Set by the owning `<lustrous-sidebar>`. */
  @property({ type: Boolean, reflect: true, attribute: "data-sidebar-collapsed" }) sidebarCollapsed = false;
  /** Density from the owning `<lustrous-sidebar>`. */
  @property({ reflect: true, attribute: "data-sidebar-density" }) sidebarDensity: LustrousSidebarDensity = "default";
  /** Expanded surface tone from the owning `<lustrous-sidebar>`. */
  @property({ reflect: true, attribute: "data-sidebar-tone" }) sidebarSurfaceTone: LustrousSidebarSurfaceTone =
    "surface-bright";
  /** Whether the owning `<lustrous-sidebar>` renders as a landmark root. */
  @property({ attribute: false }) sidebarLandmarkRoot = true;

  private sidebar?: LustrousSidebar;
  private readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);
  private hasHydrated = false;
  private readonly shellMobile = new LustrousMediaController(this, "shellMobile");

  private get effectiveMobile(): boolean {
    if (this.sidebarDensity === "mobile") return true;
    if (this.sidebarDensity === "compact-panel") return false;
    return this.shellMobile.matches;
  }

  private syncSidebarRegistration(): void {
    const nextSidebar = findEnclosingSidebar(this);
    if (this.sidebar && this.sidebar !== nextSidebar) {
      this.sidebar.unregisterPart(this);
    }
    this.sidebar = nextSidebar;
    if (this.sidebar) {
      this.sidebar.registerPart(this);
    } else {
      resetSidebarPart(this);
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.arrivedWithShadowRoot || this.hasHydrated) {
      this.syncSidebarRegistration();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.sidebar?.unregisterPart(this);
    this.sidebar = undefined;
  }

  override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.hasHydrated = true;
    if (this.arrivedWithShadowRoot && this.isConnected) {
      this.syncSidebarRegistration();
    }
    if (!this.label) {
      console.warn("<lustrous-sidebar-icon-button> requires an aria-label attribute.", this);
    }
  }

  protected override render() {
    const iconSize = this.effectiveMobile && !this.sidebarCollapsed ? "m" : "s";
    return this.renderControl(
      `variant-${this.variant} ${this.muted ? "muted" : ""}`,
      html`${renderIcon(this.icon, iconSize)}${this.badge
        ? html`<lustrous-badge-indicator class="badge" part="badge"></lustrous-badge-indicator>`
        : nothing}`,
    );
  }
}

/**
 * `<lustrous-sidebar-group>` — Vertical flex-column grouping container for sidebar items.
 * When `label` is non-blank, renders a named `<nav aria-label="...">` landmark; otherwise
 * renders a plain `<div class="group">`.
 *
 * @slot - Grouped sidebar items or parts.
 */
@customElement("lustrous-sidebar-group")
export class LustrousSidebarGroup extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
      }
      nav,
      .group {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        min-width: 0;
      }
    `,
  ];

  /** Optional accessible label that upgrades the wrapper from `<div>` to a named `<nav>` landmark. */
  @property() label = "";

  protected override render() {
    const landmarkLabel = this.label.trim() ? this.label : undefined;
    return landmarkLabel
      ? html`<nav aria-label=${landmarkLabel}><slot></slot></nav>`
      : html`<div class="group"><slot></slot></div>`;
  }
}

const headerMobileRules: CSSResult = css`
  height: 48px;
  margin-top: var(--lustrous-space-s);
`;

/**
 * `<lustrous-sidebar-header>` — 56px brand header (`52px` in `compact-panel`, `48px` on mobile)
 * with logo, product label, optional actions, and collapse/expand toggle button.
 *
 * Supports `dismiss-variant="trailing-close" | "leading-back" | "leading-menu"`, `hide-logo`
 * (wordmark-only expanded header with resting muted `sideNav` icon when collapsed), `logo-href`,
 * `logo-label`, and readonly `.anchorElement`.
 *
 * @slot logo - 24px logo mark (`<lustrous-icon size="m">` or `<img>`).
 * @slot actions - Optional header action controls shown while expanded.
 * @csspart brand - The logo and label wrapper (`<a>` when expanded with `logo-href`, `<span>` otherwise).
 * @csspart actions - The header actions container.
 * @csspart dismiss-button - The leading-back dismiss button when `dismiss-variant="leading-back"` is expanded.
 */
@customElement("lustrous-sidebar-header")
export class LustrousSidebarHeader extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    css`
      :host {
        position: relative;
        display: flex;
        align-items: center;
        flex-shrink: 0;
        width: 100%;
        height: 56px;
      }
      :host([data-sidebar-density="compact-panel"]) {
        height: 52px;
        margin-top: 0;
      }
      .leading-back,
      .leading-menu {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-inline-start: 10px;
      }
      .leading-menu {
        width: 36px;
        height: 36px;
      }
      .leading-back lustrous-tooltip,
      .leading-menu lustrous-tooltip,
      .toggle lustrous-tooltip {
        display: inline-flex;
      }
      .brand {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-s);
        height: 36px;
        min-width: 0;
        margin-inline: 10px;
        padding-inline: 6px;
        border-radius: var(--lustrous-radius-full);
        color: inherit;
        text-decoration: none;
        transition:
          margin-inline ${EASE},
          padding-inline ${EASE};
      }
      a.brand {
        cursor: pointer;
      }
      .brand.focus-ring:focus-visible {
        outline-offset: -3px;
      }
      :host([dismiss-variant="leading-back"]:not([data-sidebar-collapsed])) .brand {
        margin-inline-start: 4px;
      }
      .logo {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 24px;
        height: 24px;
      }
      .logo.muted {
        color: var(--lustrous-text-muted);
      }
      .logo[hidden] {
        display: none;
      }
      .label {
        overflow: hidden;
        white-space: nowrap;
        transition: opacity 150ms ease;
        ${lustrousType("body-large-emphasized")}
      }
      :host([data-sidebar-collapsed]) .label {
        opacity: 0;
      }
      .toggle {
        position: absolute;
        z-index: 10;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        inset-inline-end: 10px;
        width: 36px;
        height: 36px;
        border-radius: var(--lustrous-radius-full);
        background-color: var(--lustrous-color-surface-bright);
        transition: inset-inline-end ${EASE};
      }
      :host([data-sidebar-tone="surface"]) .toggle {
        background-color: var(--lustrous-color-surface);
      }
      /* Collapsed trailing toggle stays mounted and interactive; icon is transparent until hovered or focused. */
      :host([data-sidebar-collapsed]) .toggle {
        inset-inline-end: 12px;
        width: 32px;
        height: 32px;
        background-color: transparent;
      }
      :host([data-sidebar-collapsed]) .toggle.collapsed-engaged {
        background-color: var(--lustrous-color-surface);
      }
      .actions {
        position: absolute;
        z-index: 10;
        inset-inline-end: 50px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--lustrous-space-xs);
        height: 36px;
        min-width: 36px;
        opacity: 1;
        pointer-events: inherit;
        visibility: inherit;
        transition:
          opacity 150ms ease,
          visibility 0s 0s;
      }
      :host(:is([dismiss-variant="leading-back"], [dismiss-variant="leading-menu"]):not([data-sidebar-collapsed])) .actions {
        inset-inline-end: 10px;
      }
      :host([data-sidebar-collapsed]) .actions {
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
        transition:
          opacity 150ms ease,
          visibility 0s 150ms;
      }
      .actions[hidden] {
        display: none;
      }
      :host([data-sidebar-density="mobile"]) {
        ${headerMobileRules}
      }
      :host([data-sidebar-density="mobile"]) .leading-menu {
        margin-inline-start: 8px;
        width: 48px;
        height: 48px;
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed])) a.brand {
        height: 44px;
        min-width: 44px;
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed]):not([dismiss-variant="leading-back"])) .brand {
        gap: var(--lustrous-space-m);
        margin-inline-start: 16px;
        padding-inline-start: 6px;
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed])[dismiss-variant="leading-back"]) .brand {
        gap: var(--lustrous-space-m);
      }
      :host([data-sidebar-density="mobile"]) .label {
        ${lustrousType("headline-small")}
      }
      :host([data-sidebar-density="mobile"]) .actions {
        inset-inline-end: 60px;
        height: 48px;
        min-width: 48px;
      }
      :host([data-sidebar-density="mobile"]:is([dismiss-variant="leading-back"], [dismiss-variant="leading-menu"]):not([data-sidebar-collapsed])) .actions {
        inset-inline-end: 8px;
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed])) .toggle {
        inset-inline-end: 8px;
        width: 48px;
        height: 48px;
      }
      @media ${unsafeCSS(breakpoints.shellMobile)} {
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) {
          ${headerMobileRules}
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .leading-menu {
          margin-inline-start: 8px;
          width: 48px;
          height: 48px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed])) a.brand {
          height: 44px;
          min-width: 44px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed]):not([dismiss-variant="leading-back"])) .brand {
          gap: var(--lustrous-space-m);
          margin-inline-start: 16px;
          padding-inline-start: 6px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed])[dismiss-variant="leading-back"]) .brand {
          gap: var(--lustrous-space-m);
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .label {
          ${lustrousType("headline-small")}
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .actions {
          inset-inline-end: 60px;
          height: 48px;
          min-width: 48px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):is([dismiss-variant="leading-back"], [dismiss-variant="leading-menu"]):not([data-sidebar-collapsed])) .actions {
          inset-inline-end: 8px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed])) .toggle {
          inset-inline-end: 8px;
          width: 48px;
          height: 48px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .brand,
        .toggle,
        .actions,
        :host([data-sidebar-collapsed]) .actions {
          transition: none;
        }
      }
    `,
  ];

  @property() label = "";
  /**
   * Hides the 24px leading logo slot while expanded (wordmark-only header) and renders a resting
   * muted `sideNav` icon (`size="s"`) in the 24px slot when collapsed. Valid with `trailing-close`
   * and `leading-back`; ignored on `leading-menu`. @default false
   */
  @property({ type: Boolean, reflect: true, attribute: "hide-logo" }) hideLogo = false;
  @property({ reflect: true, attribute: "logo-href" }) logoHref?: string;
  /** Accessible `aria-label` placed on the brand link (`a.brand`) while expanded with `logo-href`. */
  @property({ attribute: "logo-label" }) logoLabel?: string;
  /** Header toggle placement: `trailing-close` (default), `leading-back` (leading `arrowBack` when expanded), or `leading-menu` (persistent leading `menu` toggle). @default "trailing-close" */
  @property({ reflect: true, attribute: "dismiss-variant" }) dismissVariant: LustrousSidebarDismissVariant =
    "trailing-close";
  @property({ attribute: "collapse-label" }) collapseLabel = "Close sidebar";
  @property({ attribute: "expand-label" }) expandLabel = "Open sidebar";

  @state() private hasActions = false;
  @state() private hasLogo = false;
  @state() private toggleHovered = false;
  @state() private toggleFocused = false;
  @query(".back-btn") private backBtn?: LustrousSidebarIconButton;
  @query(".toggle lustrous-sidebar-icon-button") private trailingBtn?: LustrousSidebarIconButton;
  private toggledWhileCollapsed: boolean | null = null;

  /**
   * Primary leading anchor element of the header: `.leading-menu` when `dismiss-variant="leading-menu"`,
   * `.logo` when displayed, otherwise `.brand`.
   */
  get anchorElement(): HTMLElement | null {
    if (this.dismissVariant === "leading-menu") {
      return this.shadowRoot?.querySelector<HTMLElement>(".leading-menu") ?? null;
    }
    const isLeadingBackExpanded = this.dismissVariant === "leading-back" && !this.sidebarCollapsed;
    const hasLogoSlot = this.hideLogo ? this.sidebarCollapsed : this.hasLogo || !isLeadingBackExpanded;
    if (hasLogoSlot) {
      return this.shadowRoot?.querySelector<HTMLElement>(".logo") ?? null;
    }
    return this.shadowRoot?.querySelector<HTMLElement>(".brand") ?? null;
  }

  private syncLightDomSlots(): void {
    this.hasActions = hasSlottedContent(this, "actions", true);
    this.hasLogo = hasSlottedContent(this, "logo");
  }

  private onLogoSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="logo"]');
    if (!slot) return;
    this.hasLogo = hasAssignedSlotNodes(slot);
  };

  private onActionsSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="actions"]');
    if (!slot) return;
    this.hasActions = slot.assignedElements({ flatten: true }).length > 0;
  };

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.syncLightDomSlots();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.toggleHovered = false;
    this.toggleFocused = false;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (
      !isServer &&
      this.isConnected &&
      !this.hasAttribute("defer-hydration") &&
      ((!this.hasUpdated && !this.arrivedWithShadowRoot) ||
        (this.hasUpdated &&
          ((changed.has("dismissVariant") &&
            changed.get("dismissVariant") === "leading-menu" &&
            this.dismissVariant !== "leading-menu") ||
            (changed.has("hideLogo") && changed.get("hideLogo") === true && !this.hideLogo))))
    ) {
      this.syncLightDomSlots();
    }
    const showTrailingToggle =
      this.dismissVariant === "trailing-close" || (this.dismissVariant === "leading-back" && this.sidebarCollapsed);
    if (!showTrailingToggle && (this.toggleHovered || this.toggleFocused)) {
      this.toggleHovered = false;
      this.toggleFocused = false;
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (!isServer && this.isConnected && !this.arrivedWithShadowRoot && !this.hasAttribute("defer-hydration")) {
      const actionsSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="actions"]');
      if (actionsSlot) this.hasActions = actionsSlot.assignedElements({ flatten: true }).length > 0;
      const logoSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="logo"]');
      if (logoSlot) this.hasLogo = hasAssignedSlotNodes(logoSlot);
    }
  }

  private onToggleMouseEnter = () => {
    this.toggleHovered = true;
  };

  private onToggleMouseLeave = () => {
    this.toggleHovered = false;
  };

  private onToggleFocusIn = () => {
    this.toggleFocused = true;
  };

  private onToggleFocusOut = (e: FocusEvent) => {
    const current = e.currentTarget as Node | null;
    const next = e.relatedTarget as Node | null;
    if (!current || !next || !composedContains(current, next)) {
      this.toggleFocused = false;
    }
  };

  private onToggleClick = (e: MouseEvent) => {
    const btn = e.currentTarget as HTMLElement;
    if (this.dismissVariant === "leading-back" && this.shadowRoot?.activeElement === btn) {
      this.toggledWhileCollapsed = this.sidebarCollapsed;
    }
    this.sidebar?.toggle();
  };

  private onToggleBlur = () => {
    if (this.toggledWhileCollapsed === this.sidebarCollapsed) {
      this.toggledWhileCollapsed = null;
    }
  };

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (
      changed.has("sidebarCollapsed") &&
      this.toggledWhileCollapsed !== null &&
      this.toggledWhileCollapsed !== this.sidebarCollapsed
    ) {
      this.toggledWhileCollapsed = null;
      const replacement = this.sidebarCollapsed ? this.trailingBtn : this.backBtn;
      if (replacement) {
        void replacement.updateComplete.then(() => {
          if (replacement.isConnected) replacement.focus({ preventScroll: true });
        });
      }
    }
  }

  protected override render() {
    const toggleText = this.sidebarCollapsed ? this.expandLabel : this.collapseLabel;
    const mobile = this.effectiveMobile;
    const compact = this.effectiveCompactPanel;
    const dismissClose = (mobile || compact) && !this.sidebarCollapsed;
    const isLeadingMenu = this.dismissVariant === "leading-menu";
    const isLeadingBack = this.dismissVariant === "leading-back" && !this.sidebarCollapsed;
    const showTrailingToggle = !isLeadingMenu && !isLeadingBack;
    const isLogoLink = !isLeadingMenu && !this.sidebarCollapsed && Boolean(this.logoHref);
    const isCollapsedExpandVisible = this.toggleHovered || this.toggleFocused;
    const isCollapsedHidden = this.sidebarCollapsed && !isCollapsedExpandVisible;
    const toggleVariant: LustrousSidebarIconButtonVariant =
      this.sidebarCollapsed && isCollapsedExpandVisible ? "tonal" : "on-surface";
    const hasLogoSlot = this.hideLogo ? this.sidebarCollapsed : this.hasLogo || !isLeadingBack;

    const brandInner = html`<span class="logo ${this.hideLogo ? "muted" : ""}" ?hidden=${!hasLogoSlot}
        >${this.hideLogo
          ? this.sidebarCollapsed
            ? renderIcon("sideNav", "s")
            : nothing
          : html`<slot name="logo" @slotchange=${this.onLogoSlotChange}></slot>`}</span
      >
      <span class="label" aria-hidden=${this.sidebarCollapsed ? "true" : nothing}>${this.label}</span>`;

    return html`${isLeadingMenu
        ? html`<span class="leading-menu">
            <lustrous-tooltip content=${toggleText} side=${this.sidebarCollapsed ? "right" : "bottom"}>
              <lustrous-sidebar-icon-button
                class="menu-btn"
                icon="menu"
                muted
                aria-label=${toggleText}
                aria-expanded=${this.sidebarCollapsed ? "false" : "true"}
                @click=${this.onToggleClick}
              ></lustrous-sidebar-icon-button>
            </lustrous-tooltip>
          </span>`
        : nothing}
      ${isLeadingBack
        ? html`<span class="leading-back">
            <lustrous-tooltip content=${this.collapseLabel} side="bottom">
              <lustrous-sidebar-icon-button
                part="dismiss-button"
                class="back-btn"
                muted
                icon="arrowBack"
                aria-label=${this.collapseLabel}
                aria-expanded="true"
                @blur=${this.onToggleBlur}
                @click=${this.onToggleClick}
              ></lustrous-sidebar-icon-button>
            </lustrous-tooltip>
          </span>`
        : nothing}
      ${isLeadingMenu
        ? nothing
        : isLogoLink
          ? html`<a
              part="brand"
              class="brand focus-ring"
              href=${ifDefined(sanitizeHref(this.logoHref))}
              aria-label=${this.logoLabel || nothing}
              >${brandInner}</a
            >`
          : html`<span part="brand" class="brand">${brandInner}</span>`}
      <span
        part="actions"
        class="actions"
        ?hidden=${!this.hasActions}
        ?inert=${this.sidebarCollapsed}
        aria-hidden=${this.sidebarCollapsed ? "true" : nothing}
        ><slot name="actions" @slotchange=${this.onActionsSlotChange}></slot
      ></span>
      ${showTrailingToggle
        ? html`<span
            class="toggle ${this.sidebarCollapsed && isCollapsedExpandVisible ? "collapsed-engaged" : ""}"
            @mouseenter=${this.onToggleMouseEnter}
            @mouseleave=${this.onToggleMouseLeave}
            @focusin=${this.onToggleFocusIn}
            @focusout=${this.onToggleFocusOut}
          >
            <lustrous-tooltip content=${toggleText} side=${this.sidebarCollapsed ? "right" : "bottom"}>
              <lustrous-sidebar-icon-button
                variant=${toggleVariant}
                muted
                icon=${dismissClose ? "close" : "sideNav"}
                ?data-collapsed-expand-hidden=${isCollapsedHidden}
                aria-label=${toggleText}
                aria-expanded=${this.sidebarCollapsed ? "false" : "true"}
                @blur=${this.onToggleBlur}
                @click=${this.onToggleClick}
              ></lustrous-sidebar-icon-button>
            </lustrous-tooltip>
          </span>`
        : nothing}`;
  }
}

/**
 * `<lustrous-sidebar-nav>` — Semantic `<nav>` landmark container for sidebar items and sections.
 *
 * @slot - Navigation items, groups, sections, and scroll areas.
 */
@customElement("lustrous-sidebar-nav")
export class LustrousSidebarNav extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: flex;
        flex: 1 1 auto;
        min-height: 0;
      }
      nav {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-width: 0;
        min-height: 0;
        padding-top: var(--lustrous-space-xs);
        padding-bottom: var(--lustrous-space-s);
      }
    `,
  ];

  @property() label = "Navigation";

  protected override render() {
    return html`<nav aria-label=${this.label}><slot></slot></nav>`;
  }
}

/**
 * `<lustrous-sidebar-scroll-area>` — Scrollable region inside `<lustrous-sidebar-nav>`.
 * Disables scrolling while collapsed, resets scroll offset to the top on collapse, and
 * coordinates top edge scrim suppression with descendant sticky `<lustrous-sidebar-section>` headers.
 *
 * @slot - Scrollable navigation sections and items.
 */
@customElement("lustrous-sidebar-scroll-area")
export class LustrousSidebarScrollArea extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: flex;
        flex: 1 1 auto;
        min-height: 0;
      }
      lustrous-scrollable-box {
        flex: 1 1 auto;
        min-width: 0;
        min-height: 0;
        width: 100%;
      }
      .content {
        display: flex;
        flex-direction: column;
      }
    `,
  ];

  @query("lustrous-scrollable-box") private box?: LustrousScrollableBox;
  @state() private hasStickyStart = false;
  @state() private stickyHeaderOffset = 0;
  private readonly stickySections = new Set<LustrousSidebarSection>();
  private readonly stickyResizeCleanups = new Map<LustrousSidebarSection, () => void>();
  private readonly stickyObservedElements = new Map<LustrousSidebarSection, HTMLElement>();
  private readonly stickyHeaderHeights = new Map<LustrousSidebarSection, number>();
  private stickySyncScheduled = false;
  private stickyMeasureScheduled = false;

  private clearStickyResizeObserver(section: LustrousSidebarSection): void {
    this.stickyResizeCleanups.get(section)?.();
    this.stickyResizeCleanups.delete(section);
    this.stickyObservedElements.delete(section);
    this.stickyHeaderHeights.delete(section);
  }

  private clearAllStickyResizeObservers(): void {
    for (const cleanup of this.stickyResizeCleanups.values()) cleanup();
    this.stickyResizeCleanups.clear();
    this.stickyObservedElements.clear();
    this.stickyHeaderHeights.clear();
  }

  private scheduleStickySync(): void {
    if (this.stickySyncScheduled) return;
    this.stickySyncScheduled = true;
    queueMicrotask(() => {
      this.stickySyncScheduled = false;
      if (!this.isConnected) return;
      this.pruneStickySections();
    });
  }

  private scheduleStickyMeasure(): void {
    if (this.stickyMeasureScheduled) return;
    this.stickyMeasureScheduled = true;
    queueMicrotask(() => {
      this.stickyMeasureScheduled = false;
      if (!this.isConnected) return;
      this.measureStickyHeaderOffset();
    });
  }

  private measureStickyHeaderOffset(): void {
    let maxHeight = 0;
    for (const section of this.stickySections) {
      const headerEl = section.stickyHeaderElement;
      if (!headerEl) continue;
      let h = this.stickyHeaderHeights.get(section);
      if (h === undefined) {
        h = Math.ceil(headerEl.getBoundingClientRect().height);
        this.stickyHeaderHeights.set(section, h);
      }
      if (h > maxHeight) maxHeight = h;
    }
    if (!this.arrivedWithShadowRoot || this.hasHydrated) {
      this.stickyHeaderOffset = maxHeight;
    }
  }

  private syncStickyHeaderObservers(): void {
    for (const section of [...this.stickyResizeCleanups.keys()]) {
      if (!this.stickySections.has(section)) {
        this.clearStickyResizeObserver(section);
      }
    }
    for (const section of this.stickySections) {
      const headerEl = section.stickyHeaderElement;
      if (!headerEl) {
        this.clearStickyResizeObserver(section);
        continue;
      }
      if (this.stickyObservedElements.get(section) !== headerEl) {
        this.clearStickyResizeObserver(section);
        this.stickyObservedElements.set(section, headerEl);
        this.stickyResizeCleanups.set(
          section,
          observeResize(headerEl, (entry) => {
            const blockSize = entry.borderBoxSize?.[0]?.blockSize;
            const h = Math.ceil(typeof blockSize === "number" ? blockSize : headerEl.getBoundingClientRect().height);
            this.stickyHeaderHeights.set(section, h);
            this.scheduleStickyMeasure();
          }),
        );
      }
    }
    this.measureStickyHeaderOffset();
  }

  private clearBoxStickySource(section: LustrousSidebarSection): void {
    if (this.box?.isConnected) {
      this.box.dispatchEvent(
        new CustomEvent<{ active: boolean; source: Element }>(LUSTROUS_STICKY_START_EVENT, {
          detail: { active: false, source: section },
        }),
      );
    }
  }

  private onStickyStartCapture = (e: Event) => {
    if (!e.composed || (this.box && e.composedPath()[0] === this.box)) return;
    const ev = e as CustomEvent<{ active: boolean; source?: Element }>;
    const source = ev.detail?.source;
    if (source instanceof LustrousSidebarSection && findEnclosingScrollArea(source) === this) {
      this.setSectionStickyStart(source, Boolean(ev.detail.active && source.isConnected));
    }
  };

  /** @internal Tracks descendant `<lustrous-sidebar-section>` elements with active sticky replacement headers. */
  setSectionStickyStart(section: LustrousSidebarSection, active: boolean): void {
    if (active) {
      this.stickySections.add(section);
    } else if (this.stickySections.delete(section)) {
      this.clearStickyResizeObserver(section);
      this.clearBoxStickySource(section);
    }
    this.scheduleStickySync();
  }

  private pruneStickySections(): void {
    for (const section of [...this.stickySections]) {
      if (!section.isConnected || findEnclosingScrollArea(section) !== this) {
        this.stickySections.delete(section);
        this.clearStickyResizeObserver(section);
        this.clearBoxStickySource(section);
        if (section.isConnected && section.hasUpdated) section.syncStickyStart();
      }
    }
    if (!this.arrivedWithShadowRoot || this.hasHydrated) {
      this.hasStickyStart = this.stickySections.size > 0;
    }
    this.syncStickyHeaderObservers();
  }

  private syncAssignedStickySections(slot: HTMLSlotElement): void {
    const visited = new Set<Element>();
    const visit = (elements: Iterable<Element>) => {
      for (const el of elements) {
        if (visited.has(el)) continue;
        visited.add(el);
        if (el instanceof LustrousSidebarSection) {
          if (el.isConnected && el.hasUpdated) el.syncStickyStart();
          continue;
        }
        if (el.tagName === "LUSTROUS-SIDEBAR-SCROLL-AREA" || el.tagName === "LUSTROUS-SCROLLABLE-BOX") {
          continue;
        }
        if (el instanceof HTMLSlotElement) {
          visit(el.assignedElements({ flatten: true }));
        } else if (el.shadowRoot) {
          visit(el.shadowRoot.children);
        } else {
          visit(el.children);
        }
      }
    };
    visit(slot.assignedElements({ flatten: true }));
  }

  private onSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, "slot:not([name])");
    if (!slot) return;
    this.scheduleStickySync();
    this.syncAssignedStickySections(slot);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    if (!isServer) {
      this.addEventListener(LUSTROUS_STICKY_START_EVENT, this.onStickyStartCapture, { capture: true });
    }
    this.pruneStickySections();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stickySyncScheduled = false;
    this.stickyMeasureScheduled = false;
    this.clearAllStickyResizeObservers();
    if (!isServer) {
      this.removeEventListener(LUSTROUS_STICKY_START_EVENT, this.onStickyStartCapture, { capture: true });
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.pruneStickySections();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has("sidebarCollapsed") && this.sidebarCollapsed) {
      this.box?.scrollElement?.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }

  protected override render() {
    return html`<lustrous-scrollable-box
      scrim=${this.hasStickyStart ? "end" : "both"}
      scrim-size=${SIDEBAR_SCRIM_SIZE}
      overflow-y=${this.sidebarCollapsed ? "hidden" : "auto"}
      .scrollPaddingTop=${this.stickyHeaderOffset > 0 ? this.stickyHeaderOffset : undefined}
      ><div class="content"><slot @slotchange=${this.onSlotChange}></slot></div
    ></lustrous-scrollable-box>`;
  }
}

/**
 * `<lustrous-sidebar-section>` — Titled or collapsible group of secondary navigation items.
 * Collapses smoothly to `0fr` and becomes `inert` when `<lustrous-sidebar>` collapses.
 *
 * @slot - Section items.
 * @slot action - Optional trailing control in the section header.
 * @slot header-replacement - Custom header replacing the default heading row (forces a collapsible body open without mutating `expanded`).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` (cancelable) when a `collapsible` heading is toggled.
 * @csspart toggle - The disclosure button when `collapsible` is set.
 * @csspart body - The section body container.
 */
@customElement("lustrous-sidebar-section")
export class LustrousSidebarSection extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousChevronStyles,
    css`
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        flex-shrink: 0;
        grid-template-rows: 1fr;
        opacity: 1;
        pointer-events: auto;
        visibility: inherit;
        transition:
          grid-template-rows var(--lustrous-duration-medium300) var(--lustrous-easing-standard),
          opacity var(--lustrous-motion-fade),
          visibility 0s 0s;
      }
      :host([data-sidebar-collapsed]) {
        grid-template-rows: 0fr;
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
        transition:
          grid-template-rows var(--lustrous-duration-medium300) var(--lustrous-easing-standard),
          opacity var(--lustrous-motion-fade),
          visibility 0s var(--lustrous-duration-short150);
      }
      .collapse-inner {
        min-height: 0;
        overflow: clip;
      }
      section {
        display: flex;
        flex-direction: column;
        margin-top: var(--lustrous-space-m);
        overflow: hidden;
        white-space: nowrap;
      }
      section.sticky-header {
        overflow: clip;
      }
      .header-replacement {
        display: flex;
        flex-direction: column;
      }
      .header-replacement[hidden] {
        display: none;
      }
      .header-replacement.sticky {
        position: sticky;
        top: 0;
        z-index: 1;
        background-color: var(--lustrous-color-surface-bright);
      }
      :host([data-sidebar-tone="surface"]) .header-replacement.sticky {
        background-color: var(--lustrous-color-surface);
      }
      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: 28px;
        padding-inline: var(--lustrous-space-l) var(--lustrous-space-m);
        color: var(--lustrous-color-on-surface-variant);
        white-space: nowrap;
        ${lustrousType("body-small-emphasized")}
      }
      .section-header[hidden] {
        display: none;
      }
      .section-header.collapsible {
        height: 32px;
        padding-inline: 0;
      }
      .toggle {
        all: unset;
        box-sizing: border-box;
        display: flex;
        flex: 1 1 auto;
        align-items: center;
        gap: var(--lustrous-space-xs);
        min-width: 0;
        height: 100%;
        padding-inline-start: var(--lustrous-space-l);
        color: var(--lustrous-color-on-surface-variant);
        cursor: pointer;
        user-select: none;
      }
      .toggle.focus-ring:focus-visible {
        outline-offset: -3px;
      }
      .title {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .chevron {
        display: inline-flex;
        flex-shrink: 0;
        transition: opacity 200ms ease;
      }
      @media ${unsafeCSS(breakpoints.shellDesktop)} {
        :host(:not([data-sidebar-density="mobile"])) .chevron {
          opacity: 0;
        }
        :host(:not([data-sidebar-density="mobile"])) .section-header.collapsible:hover .chevron,
        :host(:not([data-sidebar-density="mobile"])) .toggle:focus-visible .chevron {
          opacity: 1;
        }
      }
      :host([data-sidebar-density="compact-panel"]) .section-header {
        height: 32px;
        padding-inline: var(--lustrous-space-xl) var(--lustrous-space-m);
        ${lustrousType("body-medium")}
      }
      :host([data-sidebar-density="compact-panel"]) .section-header.collapsible {
        height: 36px;
        padding-inline: 0;
      }
      :host([data-sidebar-density="compact-panel"]) .toggle {
        padding-inline-start: var(--lustrous-space-xl);
      }
      :host([data-sidebar-density="compact-panel"]) .chevron {
        opacity: 0;
      }
      :host([data-sidebar-density="compact-panel"]) .section-header.collapsible:hover .chevron,
      :host([data-sidebar-density="compact-panel"]) .toggle:focus-visible .chevron {
        opacity: 1;
      }
      :host([expanded="false"]) .chevron {
        opacity: 1 !important;
      }
      .action {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        margin-inline-end: var(--lustrous-space-m);
      }
      .action[hidden] {
        display: none;
      }
      .body {
        display: flex;
        flex-direction: column;
      }
      :host([collapsible]) .body {
        display: grid;
        grid-template-rows: 1fr;
        transition: grid-template-rows 200ms cubic-bezier(0.2, 0, 0, 1);
      }
      :host([collapsible]) .body.folded {
        grid-template-rows: 0fr;
      }
      .inner {
        display: flex;
        flex-direction: column;
        min-height: 0;
      }
      .body.clip .inner {
        overflow: hidden;
      }
      :host([data-sidebar-density="mobile"]) section {
        margin-top: var(--lustrous-space-l);
      }
      :host([data-sidebar-density="mobile"]) .section-header {
        padding-inline: var(--lustrous-space-2xl) var(--lustrous-space-s);
        ${lustrousType("body-large")}
      }
      :host([data-sidebar-density="mobile"]) .section-header.collapsible {
        height: 44px;
        padding-inline: 0;
      }
      :host([data-sidebar-density="mobile"]) .toggle {
        padding-inline-start: var(--lustrous-space-2xl);
      }
      :host([data-sidebar-density="mobile"]) .chevron {
        opacity: 1;
      }
      :host([data-sidebar-density="mobile"]) .chevron svg {
        width: 24px;
        height: 24px;
      }
      :host([data-sidebar-density="mobile"]) .action {
        margin-inline-end: var(--lustrous-space-s);
      }
      @media ${unsafeCSS(breakpoints.shellMobile)} {
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) section {
          margin-top: var(--lustrous-space-l);
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .section-header {
          padding-inline: var(--lustrous-space-2xl) var(--lustrous-space-s);
          ${lustrousType("body-large")}
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .section-header.collapsible {
          height: 44px;
          padding-inline: 0;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .toggle {
          padding-inline-start: var(--lustrous-space-2xl);
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .chevron svg {
          width: 24px;
          height: 24px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .action {
          margin-inline-end: var(--lustrous-space-s);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        :host,
        :host([data-sidebar-collapsed]),
        .chevron,
        :host([collapsible]) .body {
          transition: none;
        }
      }
    `,
  ];

  @property() heading = "";
  @property({ type: Boolean, reflect: true }) collapsible = false;

  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => v !== "false",
      toAttribute: (v: boolean) => (v ? null : "false"),
    },
  })
  expanded = true;

  @property({ attribute: "toggle-label" }) toggleLabel = "";
  /** Pins the slotted `header-replacement` bar to the top of the enclosing scroll area and suppresses its top edge scrim. */
  @property({ type: Boolean, reflect: true, attribute: "sticky-header-replacement" }) stickyHeaderReplacement = false;

  @state() private hasAction = false;
  @state() private hasHeaderReplacement = false;
  @state() private clip = false;
  private scrollArea?: LustrousSidebarScrollArea;
  private scrollBox?: HTMLElement;
  private lastStickyStart = false;
  private readonly observedSlotTargets = new Set<EventTarget>();
  private readonly awaitedWrapperTags = new Set<string>();
  private prevEffectiveExpanded?: boolean;
  private clipTimer?: ReturnType<typeof setTimeout>;

  private get isHeaderSticky(): boolean {
    return this.hasHeaderReplacement && this.stickyHeaderReplacement && !this.sidebarCollapsed;
  }

  /** @internal Active sticky header-replacement wrapper element, or `null` when not sticky. */
  get stickyHeaderElement(): HTMLElement | null {
    if (!this.isHeaderSticky) return null;
    return this.renderRoot.querySelector<HTMLElement>(".header-replacement");
  }

  private syncLightDomSlots(): void {
    this.hasAction = hasSlottedContent(this, "action", true);
    this.hasHeaderReplacement = hasSlottedContent(this, "header-replacement");
  }

  private clearScrollBoxSticky(box: HTMLElement | undefined): void {
    if (!isServer && box?.isConnected) {
      box.dispatchEvent(
        new CustomEvent<{ active: boolean; source: Element }>(LUSTROUS_STICKY_START_EVENT, {
          detail: { active: false, source: this },
        }),
      );
    }
  }

  private onAncestorSlotChange = () => {
    if (this.isConnected && this.hasUpdated) {
      this.syncStickyStart();
    }
  };

  private clearStickySlotObservers(): void {
    for (const target of this.observedSlotTargets) {
      target.removeEventListener("slotchange", this.onAncestorSlotChange);
    }
    this.observedSlotTargets.clear();
  }

  private syncStickySlotObservers(): void {
    if (isServer || !this.isConnected || (!this.stickyHeaderReplacement && !this.lastStickyStart)) {
      this.clearStickySlotObservers();
      return;
    }
    const nextTargets = new Set<EventTarget>();
    let cur: Node | null = this;
    while (cur) {
      if (cur instanceof Element) {
        if (cur.assignedSlot) nextTargets.add(cur.assignedSlot);
        if (cur !== this) {
          if (cur.shadowRoot) nextTargets.add(cur.shadowRoot);
          if (
            cur.namespaceURI === "http://www.w3.org/1999/xhtml" &&
            typeof cur.localName === "string" &&
            cur.localName.includes("-") &&
            typeof customElements !== "undefined" &&
            !customElements.get(cur.localName)
          ) {
            const tag = cur.localName;
            if (!this.awaitedWrapperTags.has(tag)) {
              this.awaitedWrapperTags.add(tag);
              void customElements.whenDefined(tag).then(
                () => {
                  if (this.isConnected && this.hasUpdated && (this.stickyHeaderReplacement || this.lastStickyStart)) {
                    this.syncStickyStart();
                  }
                },
                () => {},
              );
            }
          }
          if (
            cur instanceof LustrousSidebarScrollArea ||
            (cur instanceof HTMLElement && cur.tagName === "LUSTROUS-SCROLLABLE-BOX" && !isScrollAreaInternalBox(cur))
          ) {
            break;
          }
        }
        cur = cur.assignedSlot ?? cur.parentNode;
      } else if (cur instanceof ShadowRoot) {
        cur = cur.host;
      } else {
        break;
      }
    }
    for (const target of this.observedSlotTargets) {
      if (!nextTargets.has(target)) {
        target.removeEventListener("slotchange", this.onAncestorSlotChange);
        this.observedSlotTargets.delete(target);
      }
    }
    for (const target of nextTargets) {
      if (!this.observedSlotTargets.has(target)) {
        target.addEventListener("slotchange", this.onAncestorSlotChange);
        this.observedSlotTargets.add(target);
      }
    }
  }

  /** @internal Recomputes flat-tree scroll-container ownership and sticky-start scrim state. */
  syncStickyStart(force = false): void {
    if (isServer) return;
    const prevScrollArea = this.scrollArea;
    const prevScrollBox = this.scrollBox;
    const wasSticky = this.lastStickyStart;
    const nextScrollArea = this.isConnected ? findEnclosingScrollArea(this) : undefined;
    const nextScrollBox = this.isConnected ? findEnclosingScrollBox(this) : undefined;
    if (this.isConnected && (!this.arrivedWithShadowRoot || this.hasHydrated)) {
      const nextSidebar = findEnclosingSidebar(this);
      if (nextSidebar !== this.sidebar) {
        this.sidebar?.unregisterPart(this);
        this.sidebar = nextSidebar;
        if (nextSidebar) {
          nextSidebar.registerPart(this);
        } else {
          resetSidebarPart(this);
        }
      }
    }
    const areaChanged = prevScrollArea !== nextScrollArea;
    const boxChanged = prevScrollBox !== nextScrollBox;
    const active = this.isConnected && this.isHeaderSticky && Boolean(nextScrollArea || nextScrollBox);
    const shouldNotify = force || active !== wasSticky || (active && (areaChanged || boxChanged));
    this.scrollArea = nextScrollArea;
    this.scrollBox = nextScrollBox;
    this.lastStickyStart = active;
    this.toggleAttribute(LUSTROUS_STICKY_START_ATTR, active);
    if (wasSticky) {
      if (areaChanged && prevScrollArea) prevScrollArea.setSectionStickyStart(this, false);
      if (boxChanged && prevScrollBox) this.clearScrollBoxSticky(prevScrollBox);
    }
    if (shouldNotify) {
      this.scrollArea?.setSectionStickyStart(this, active);
      if (!active) this.clearScrollBoxSticky(this.scrollBox);
      if (this.scrollBox) notifyStickyStart(this, active);
    }
    this.syncStickySlotObservers();
  }

  private onActionSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="action"]');
    if (!slot) return;
    this.hasAction = slot.assignedElements({ flatten: true }).length > 0;
  };

  private onHeaderReplacementSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="header-replacement"]');
    if (!slot) return;
    this.hasHeaderReplacement = hasAssignedSlotNodes(slot);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    const nextScrollArea = findEnclosingScrollArea(this);
    const nextScrollBox = findEnclosingScrollBox(this);
    if (this.lastStickyStart) {
      if (this.scrollArea && this.scrollArea !== nextScrollArea) {
        this.scrollArea.setSectionStickyStart(this, false);
      }
      if (this.scrollBox && this.scrollBox !== nextScrollBox) {
        this.clearScrollBoxSticky(this.scrollBox);
      }
    }
    this.scrollArea = nextScrollArea;
    this.scrollBox = nextScrollBox;
    if (this.hasUpdated) {
      this.syncLightDomSlots();
      this.syncStickyStart(true);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.clipTimer);
    this.clearStickySlotObservers();
    const prevScrollArea = this.scrollArea;
    const prevScrollBox = this.scrollBox;
    this.scrollArea = undefined;
    this.scrollBox = undefined;
    if (this.lastStickyStart) {
      this.lastStickyStart = false;
      prevScrollArea?.setSectionStickyStart(this, false);
      if (!isServer) {
        this.removeAttribute(LUSTROUS_STICKY_START_ATTR);
        this.clearScrollBoxSticky(prevScrollBox);
        notifyStickyStart(this, false);
      }
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!isServer && this.isConnected && !this.hasAttribute("defer-hydration")) {
      if (!this.hasUpdated && !this.arrivedWithShadowRoot) {
        this.syncLightDomSlots();
      } else if (
        this.hasUpdated &&
        (changed.has("collapsible") ||
          (changed.has("hasHeaderReplacement") &&
            changed.get("hasHeaderReplacement") === true &&
            !this.hasHeaderReplacement))
      ) {
        this.hasAction = hasSlottedContent(this, "action", true);
      }
    }
    const effectiveExpanded = this.hasHeaderReplacement || this.expanded;
    if (changed.has("expanded") || changed.has("collapsible") || changed.has("hasHeaderReplacement")) {
      clearTimeout(this.clipTimer);
      if (!this.collapsible) this.clip = false;
      else if (!effectiveExpanded) this.clip = true;
      else if (this.prevEffectiveExpanded === false && typeof window !== "undefined") {
        this.clip = true;
        this.clipTimer = setTimeout(() => {
          this.clip = false;
        }, 220);
      } else {
        this.clip = false;
      }
    }
    this.prevEffectiveExpanded = effectiveExpanded;
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (!isServer && this.isConnected && !this.arrivedWithShadowRoot && !this.hasAttribute("defer-hydration")) {
      const actionSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="action"]');
      if (actionSlot) this.hasAction = actionSlot.assignedElements({ flatten: true }).length > 0;
      const replacementSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="header-replacement"]');
      if (replacementSlot) this.hasHeaderReplacement = hasAssignedSlotNodes(replacementSlot);
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.syncStickyStart();
  }

  toggle(): void {
    const next = !this.expanded;
    const ev = new CustomEvent("lustrous-toggle", {
      detail: { open: next },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) this.expanded = next;
  }

  private renderAction() {
    return html`<slot name="action" @slotchange=${this.onActionSlotChange}></slot>`;
  }

  protected override render() {
    const effectiveExpanded = this.hasHeaderReplacement || this.expanded;
    const folded = this.collapsible && !effectiveExpanded;
    const isHeaderSticky = this.isHeaderSticky;
    const header = this.collapsible
      ? html`<div class="section-header collapsible">
          <button
            part="toggle"
            class="toggle focus-ring"
            type="button"
            aria-expanded=${this.expanded ? "true" : "false"}
            aria-controls="body"
            aria-label=${this.toggleLabel || (this.heading ? `Toggle ${this.heading}` : nothing)}
            @click=${() => this.toggle()}
          >
            <span id="h" class="title">${this.heading}</span>
            <span class="chevron" aria-hidden="true">${renderChevron(this.expanded, "s", "end")}</span>
          </button>
          <span class="action" ?hidden=${!this.hasAction}>${this.renderAction()}</span>
        </div>`
      : html`<div class="section-header" ?hidden=${!this.heading && !this.hasAction}>
          <span id="h">${this.heading}</span>
          ${this.renderAction()}
        </div>`;

    return html`<div
      class="collapse-inner"
      ?inert=${this.sidebarCollapsed}
      aria-hidden=${this.sidebarCollapsed ? "true" : nothing}
    >
      <section
        class=${isHeaderSticky ? "sticky-header" : ""}
        aria-labelledby=${!this.hasHeaderReplacement && this.heading ? "h" : nothing}
        ?inert=${this.sidebarCollapsed}
      >
        <div class="header-replacement ${isHeaderSticky ? "sticky" : ""}" ?hidden=${!this.hasHeaderReplacement}>
          <slot name="header-replacement" @slotchange=${this.onHeaderReplacementSlotChange}></slot>
        </div>
        ${this.hasHeaderReplacement ? nothing : header}
        <div part="body" id="body" class="body ${folded ? "folded" : ""} ${this.clip ? "clip" : ""}" ?inert=${folded}>
          <div class="inner"><slot></slot></div>
        </div>
      </section>
    </div>`;
  }
}

/**
 * `<lustrous-sidebar-message>` — Inline empty/status message aligned with sidebar rows.
 * Collapses smoothly to `0fr` when `<lustrous-sidebar>` collapses, preserves expanded width
 * so copy does not reflow during collapse transitions, isolates plain-string `heading` and
 * `description` in `<bdi>` elements, and optionally announces `announcement` via `role="status"`.
 *
 * @slot - Supplementary action or link below `description`.
 * @slot heading - Custom rich heading content (left untouched by `<bdi>` isolation).
 * @csspart icon - The leading icon container.
 * @csspart text - The heading/description stack.
 */
@customElement("lustrous-sidebar-message")
export class LustrousSidebarMessage extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    lustrousSrOnly,
    css`
      :host {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        flex-shrink: 0;
        grid-template-rows: 1fr;
        opacity: 1;
        pointer-events: auto;
        visibility: inherit;
        transition:
          grid-template-rows var(--lustrous-duration-medium300) var(--lustrous-easing-standard),
          opacity var(--lustrous-motion-fade),
          visibility 0s 0s;
      }
      :host([data-sidebar-collapsed]) {
        grid-template-rows: 0fr;
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
        transition:
          grid-template-rows var(--lustrous-duration-medium300) var(--lustrous-easing-standard),
          opacity var(--lustrous-motion-fade),
          visibility 0s var(--lustrous-duration-short150);
      }
      .collapse-inner {
        min-height: 0;
        overflow: clip;
      }
      .message {
        display: flex;
        align-items: flex-start;
        gap: var(--lustrous-space-m);
        box-sizing: border-box;
        width: calc(var(--_lustrous-sidebar-width, 272px) - 20px);
        margin-inline: 10px;
        padding: var(--lustrous-space-s);
        overflow: hidden;
        white-space: normal;
        ${lustrousType("body-small")}
      }
      :host([data-sidebar-density="compact-panel"]) .message {
        width: auto;
        padding: var(--lustrous-space-s) var(--lustrous-space-m);
      }
      bdi {
        display: inline;
      }
      .icon {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 18px;
      }
      .icon[hidden],
      .heading[hidden],
      .description[hidden] {
        display: none;
      }
      .text {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        min-width: 0;
      }
      .description {
        color: var(--lustrous-text-muted);
      }
      @media (prefers-reduced-motion: reduce) {
        :host,
        :host([data-sidebar-collapsed]) {
          transition: none;
        }
      }
    `,
  ];

  @property({ reflect: true }) icon?: LustrousIconName;
  @property() heading = "";
  @property() description = "";
  @property() announcement?: string;

  @state() private liveText = "";
  @state() private hasHeadingSlot = false;
  private liveTimer?: ReturnType<typeof setTimeout>;

  private syncLightDomSlots(): void {
    this.hasHeadingSlot = hasSlottedContent(this, "heading");
  }

  private onHeadingSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="heading"]');
    if (!slot) return;
    this.hasHeadingSlot = hasAssignedSlotNodes(slot);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.syncLightDomSlots();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.liveTimer);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (
      !isServer &&
      !this.hasUpdated &&
      !this.arrivedWithShadowRoot &&
      this.isConnected &&
      !this.hasAttribute("defer-hydration")
    ) {
      this.syncLightDomSlots();
    }
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (!isServer && this.isConnected && !this.arrivedWithShadowRoot && !this.hasAttribute("defer-hydration")) {
      const headingSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="heading"]');
      if (headingSlot) this.hasHeadingSlot = hasAssignedSlotNodes(headingSlot);
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has("announcement")) {
      clearTimeout(this.liveTimer);
      if (this.announcement === undefined) {
        this.liveText = "";
      } else {
        this.liveTimer = setTimeout(() => {
          this.liveText = this.announcement ?? "";
        }, 100);
      }
    }
  }

  protected override render() {
    return html`<div
      class="collapse-inner"
      ?inert=${this.sidebarCollapsed}
      aria-hidden=${this.sidebarCollapsed ? "true" : nothing}
    >
      <div class="message">
        ${this.announcement !== undefined
          ? html`<span class="sr-only" role="status">${this.liveText}</span>`
          : nothing}
        <span part="icon" class="icon" ?hidden=${!this.icon} aria-hidden="true"
          >${this.icon ? renderIcon(this.icon, "s") : nothing}</span
        >
        <div part="text" class="text" ?inert=${this.sidebarCollapsed}>
          <div class="heading" ?hidden=${!this.heading && !this.hasHeadingSlot}>
            <slot name="heading" @slotchange=${this.onHeadingSlotChange}>${isolateMessageText(this.heading)}</slot>
          </div>
          <div class="description" ?hidden=${!this.description}>${isolateMessageText(this.description)}</div>
          <slot></slot>
        </div>
      </div>
    </div>`;
  }
}

/**
 * `<lustrous-sidebar-footer>` — Bottom-docked stack for settings, help, and account items.
 *
 * @slot - Footer items.
 */
@customElement("lustrous-sidebar-footer")
export class LustrousSidebarFooter extends LustrousSidebarPart {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        gap: var(--lustrous-space-xs);
        width: 100%;
        padding-block: var(--lustrous-space-s);
      }
      :host([data-sidebar-density="compact-panel"]) {
        padding-inline: 0;
        padding-bottom: var(--lustrous-space-m);
      }
      :host([data-sidebar-density="mobile"]) {
        padding-inline: 12px 10px;
        padding-bottom: 14px;
      }
      @media ${unsafeCSS(breakpoints.shellMobile)} {
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) {
          padding-inline: 12px 10px;
          padding-bottom: 14px;
        }
      }
    `,
  ];

  protected override render() {
    return html`<slot></slot>`;
  }
}

const TRAILING_SLOT = 28;
const TRAILING_SLOT_COMPACT = 28;
const TRAILING_SLOT_MOBILE = 36;
const BADGE_DOT = 20;
const BADGE_ICON = 16;
const GAP = 4;
const SLOT_INSET_COMPACT = 6;
const NESTED_HOVER_CLOSE_DELAY = 150;
const DEFAULT_MAX_EDIT_LENGTH = 128;

export type LustrousSidebarBadge = "unread" | "needs-input" | "in-progress";

/**
 * `<lustrous-sidebar-item>` — Navigation row inside `<lustrous-sidebar>`.
 *
 * - Collapses smoothly into a `36×36` icon pill centered in the `56px` rail with a right-aligned
 *   `<lustrous-tooltip>` label; when expanded, shows a tooltip only when `.label` is truncated
 *   (syncing `.truncationTarget` in `updated()`).
 * - Supports `leading` slot, reflected tri-state `pressed`, status `badge`
 *   (`"unread" | "needs-input" | "in-progress"`), `pill-badge` (`badge-placement`, `badge-size`,
 *   `badge-variant`), `pinned`, `meta`, `pending` / `has-pending-icon` shimmer states,
 *   non-interactive `as="div"` rows, lazy-mounted detached `.actions` (`<lustrous-menu>`),
 *   nested flyout `.items` (`<lustrous-menu max-height="available">`), inline rename (`editing`),
 *   and automatic mobile touch sizing below `960px`.
 *
 * @slot leading - Optional decorative leading adornment placed after the icon and before the label while expanded.
 * @slot badge - Optional inline pill badge (e.g. `<lustrous-badge slot="badge">New</lustrous-badge>`) after the label.
 * @fires lustrous-actions-open-change - `CustomEvent<{ open: boolean }>` when the row's actions menu transitions open or closed.
 * @fires lustrous-items-open-change - `CustomEvent<{ open: boolean }>` when the row's nested items flyout transitions open or closed.
 * @fires lustrous-edit-commit - `CustomEvent<{ value: string }>` (cancelable) when inline rename commits a modified non-empty title.
 * @fires lustrous-edit-cancel - `CustomEvent<void>` (cancelable) when inline rename cancels via `Escape` or an empty/unchanged exit.
 * @csspart row - The interactive `<button>`, `<a>`, or non-interactive `<div>` (`as="div"`).
 * @csspart glimmer - The loading shimmer bar rendered when `pending` is true.
 * @csspart edit-input - The inline rename `<input>` while `editing` is active.
 */
@customElement("lustrous-sidebar-item")
export class LustrousSidebarItem extends LustrousSidebarPart {
  static override shadowRootOptions: ShadowRootInit = {
    ...LustrousElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousStateLayer,
    css`
      :host {
        display: block;
        flex-shrink: 0;
      }
      lustrous-tooltip.row-tip {
        display: block;
        flex: 1 1 auto;
        min-width: 0;
        width: 100%;
      }
      lustrous-tooltip.badge {
        display: inline-flex;
      }
      .shell {
        position: relative;
        min-width: 0;
        display: flex;
        align-items: center;
        margin-inline: 10px;
      }
      :host(:not([disabled]):not([as="div"])) .shell:hover .row::after {
        opacity: 1;
      }
      lustrous-menu.nest {
        display: block;
        width: 100%;
      }
      .row {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-m);
        width: 100%;
        height: 36px;
        padding-inline: 8px;
        border-radius: var(--lustrous-radius-full);
        color: var(--lustrous-color-on-surface);
        text-decoration: none;
        cursor: pointer;
        transition:
          padding-inline ${EASE},
          background-color 150ms ease;
      }
      .row.focus-ring:focus-visible {
        outline-offset: -3px;
      }
      .row.reserve {
        padding-inline-end: var(--_lustrous-reserve);
      }
      :host([data-sidebar-collapsed]) .row {
        padding-inline: 8px;
      }
      .row.active,
      .row.nest-open {
        background-color: var(--lustrous-color-surface-dim);
      }
      .row.active {
        ${lustrousSelectionIndicator}
      }
      .row.non-interactive {
        cursor: default;
      }
      :host([disabled]) .row {
        opacity: 0.5;
        cursor: not-allowed;
      }
      :host([disabled]) .row::after {
        opacity: 0;
      }
      .icon {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 20px;
        height: 20px;
      }
      .icon.muted {
        color: var(--lustrous-text-muted);
      }
      .leading {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .leading[hidden] {
        display: none;
      }
      .label-track {
        display: flex;
        align-items: center;
        flex: 1 1 auto;
        min-width: 0;
        gap: var(--lustrous-space-m);
      }
      .label-track.inline {
        gap: var(--lustrous-space-s);
      }
      .label-track.inline .label {
        flex: 0 1 auto;
      }
      .collapsed-unread {
        position: absolute;
        top: -4px;
        inset-inline-end: -4px;
        z-index: 1;
      }
      .label,
      .meta,
      .pill-badge {
        overflow: hidden;
        white-space: nowrap;
        transition: opacity 150ms ease;
      }
      .pill-badge {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        overflow: visible;
      }
      .pill-badge[hidden] {
        display: none;
      }
      .label {
        flex: 1 1 auto;
        min-width: 0;
        text-overflow: ellipsis;
        ${lustrousType("body-small")}
      }
      .row.active .label {
        ${lustrousType("body-small-emphasized")}
      }
      .meta {
        flex-shrink: 0;
        color: var(--lustrous-color-on-surface-variant);
        ${lustrousType("body-small")}
      }
      .glimmer {
        display: block;
        width: 72%;
        height: 12px;
        border-radius: var(--lustrous-radius-xs);
        background: linear-gradient(
          90deg,
          var(--lustrous-color-surface-container) 0%,
          var(--lustrous-color-surface-container-high) 50%,
          var(--lustrous-color-surface-container) 100%
        );
        background-size: 200% 100%;
        animation: lustrous-sidebar-shimmer 1.4s ease-in-out infinite;
      }
      .glimmer.pending-icon {
        width: 100%;
        height: 100%;
        border-radius: var(--lustrous-radius-full);
      }
      @keyframes lustrous-sidebar-shimmer {
        from {
          background-position: 200% 0;
        }
        to {
          background-position: -200% 0;
        }
      }
      .edit-frame {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-m);
        width: 100%;
        height: 36px;
        padding-inline: 11px;
        border-radius: var(--lustrous-radius-full);
        background-color: var(--lustrous-color-surface-bright);
        border: 1px solid var(--lustrous-color-outline);
        outline: 2px solid transparent;
        outline-offset: -2px;
        cursor: text;
      }
      :host([data-sidebar-tone="surface"]) .edit-frame {
        background-color: var(--lustrous-color-surface);
      }
      .edit-frame:focus-within {
        border-color: var(--lustrous-color-primary);
        outline-color: var(--lustrous-color-primary);
      }
      .edit-input {
        all: unset;
        user-select: text;
        -webkit-user-select: text;
        box-sizing: border-box;
        flex: 1 1 auto;
        min-width: 0;
        width: 100%;
        color: var(--lustrous-color-on-surface);
        caret-color: currentColor;
        ${lustrousType("body-small")}
      }
      :host([data-sidebar-collapsed]) .label,
      :host([data-sidebar-collapsed]) .pill-badge,
      :host([data-sidebar-collapsed]) .meta {
        opacity: 0;
        pointer-events: none;
      }
      .trailing {
        position: absolute;
        top: 0;
        bottom: 0;
        inset-inline-end: ${GAP}px;
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-xs);
        opacity: 1;
        pointer-events: inherit;
        visibility: inherit;
        transition:
          opacity 150ms ease,
          visibility 0s 0s;
      }
      .trailing.passthrough {
        pointer-events: none;
      }
      :host([data-sidebar-collapsed]) .trailing {
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
        transition:
          opacity 150ms ease,
          visibility 0s 150ms;
      }
      .trailing.editing-hidden {
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
      }
      .slot {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: ${TRAILING_SLOT}px;
        height: 100%;
      }
      .badge {
        transition: opacity 150ms ease;
      }
      lustrous-badge-indicator.labelled {
        pointer-events: auto;
      }
      .status {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .status.needs-input {
        color: var(--lustrous-color-error);
      }
      .status.in-progress {
        color: var(--lustrous-color-on-surface);
      }
      .slot .badge,
      .slot .pin {
        position: absolute;
      }
      .pin {
        display: inline-flex;
        transition: opacity 150ms ease;
      }
      .overflow {
        opacity: 0;
        transition: opacity 150ms ease;
      }
      .shell.has-actions:hover .overflow,
      .shell.has-actions:focus-within .overflow,
      .shell.actions-open .overflow {
        opacity: 1;
      }
      .shell.has-actions:hover .swap,
      .shell.has-actions:focus-within .swap,
      .shell.actions-open .swap {
        opacity: 0;
      }
      :host([data-sidebar-density="compact-panel"]:not([data-sidebar-collapsed])) .row {
        height: 40px;
        border-radius: var(--lustrous-radius-s);
        padding-inline-start: 12px;
      }
      :host([data-sidebar-density="compact-panel"]:not([data-sidebar-collapsed])) .row:not(.reserve) {
        padding-inline-end: 12px;
      }
      :host([data-sidebar-density="compact-panel"]) .label {
        ${lustrousType("body-large")}
      }
      :host([data-sidebar-density="compact-panel"]) .row.active .label {
        ${lustrousType("body-large-emphasized")}
      }
      :host([data-sidebar-density="compact-panel"]) .edit-frame {
        height: 40px;
        border-radius: var(--lustrous-radius-s);
        padding-inline: 11px;
      }
      :host([data-sidebar-density="compact-panel"]) .edit-input {
        ${lustrousType("body-large")}
      }
      :host([data-sidebar-density="compact-panel"]) .trailing {
        inset-inline-end: ${SLOT_INSET_COMPACT}px;
      }
      :host([data-sidebar-density="compact-panel"]) .slot {
        width: ${TRAILING_SLOT_COMPACT}px;
      }
      :host([data-sidebar-density="compact-panel"]) .overflow,
      :host([data-sidebar-density="compact-panel"]) .overflow::part(button) {
        width: ${TRAILING_SLOT_COMPACT}px;
        height: ${TRAILING_SLOT_COMPACT}px;
      }
      :host([data-sidebar-density="mobile"]) .row {
        height: 44px;
        gap: var(--lustrous-space-m);
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed])) .row {
        padding-inline-start: 16px;
      }
      :host([data-sidebar-density="mobile"]:not([data-sidebar-collapsed])) .row:not(.reserve) {
        padding-inline-end: 16px;
      }
      :host([data-sidebar-density="mobile"]) .icon,
      :host([data-sidebar-density="mobile"]) .icon svg {
        width: 24px;
        height: 24px;
      }
      :host([data-sidebar-density="mobile"]) .label {
        ${lustrousType("body-large")}
      }
      :host([data-sidebar-density="mobile"]) .row.active .label {
        ${lustrousType("body-large-emphasized")}
      }
      :host([data-sidebar-density="mobile"]) .edit-frame {
        height: 44px;
        padding-inline: 15px;
      }
      :host([data-sidebar-density="mobile"]) .edit-input {
        ${lustrousType("body-large")}
      }
      :host([data-sidebar-density="mobile"]) .trailing {
        inset-inline-end: 0;
      }
      :host([data-sidebar-density="mobile"]) .slot {
        width: ${TRAILING_SLOT_MOBILE}px;
      }
      :host([data-sidebar-density="mobile"]) .overflow,
      :host([data-sidebar-density="mobile"]) .overflow::part(button) {
        --_lustrous-compact-s-min-target: 0px;
        width: ${TRAILING_SLOT_MOBILE}px;
        height: ${TRAILING_SLOT_MOBILE}px;
      }
      :host([data-sidebar-density="mobile"]) .shell.has-actions .overflow {
        opacity: 1;
      }
      :host([data-sidebar-density="mobile"]) .shell.has-actions .swap {
        opacity: 0;
      }
      @media ${unsafeCSS(breakpoints.shellMobile)} {
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .row {
          height: 44px;
          gap: var(--lustrous-space-m);
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed])) .row {
          padding-inline-start: 16px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"]):not([data-sidebar-collapsed])) .row:not(.reserve) {
          padding-inline-end: 16px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .icon,
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .icon svg {
          width: 24px;
          height: 24px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .label {
          ${lustrousType("body-large")}
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .row.active .label {
          ${lustrousType("body-large-emphasized")}
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .edit-frame {
          height: 44px;
          padding-inline: 15px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .edit-input {
          ${lustrousType("body-large")}
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .trailing {
          inset-inline-end: 0;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .slot {
          width: ${TRAILING_SLOT_MOBILE}px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .overflow,
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .overflow::part(button) {
          --_lustrous-compact-s-min-target: 0px;
          width: ${TRAILING_SLOT_MOBILE}px;
          height: ${TRAILING_SLOT_MOBILE}px;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .shell.has-actions .overflow {
          opacity: 1;
        }
        :host(:not([data-sidebar-density="compact-panel"]):not([data-sidebar-density="mobile"])) .shell.has-actions .swap {
          opacity: 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .row,
        .trailing,
        :host([data-sidebar-collapsed]) .trailing,
        .glimmer {
          transition: none;
          animation: none;
        }
      }
      @media (forced-colors: active) {
        .row.active,
        .row.nest-open {
          border: 1px solid Highlight;
        }
        .edit-frame {
          border-color: ButtonBorder;
        }
        .edit-frame:focus-within {
          border-color: Highlight;
          outline-color: Highlight;
        }
        .status.needs-input {
          color: Highlight;
        }
        .status.in-progress {
          color: CanvasText;
        }
      }
    `,
  ];

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "role"];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if (name === "role" && old !== value) this.requestUpdate();
  }

  /** Renders `"button"` (default, or `<a>` when `href` is set) or a non-interactive `"div"` row. */
  @property({ reflect: true }) as?: LustrousSidebarItemAs;
  @property() label = "";
  @property({ reflect: true }) icon?: LustrousIconName;
  @property({ type: Boolean, reflect: true }) active = false;
  /**
   * Reflected tri-state toggle for plain button rows: absent = `undefined` (not a toggle),
   * present/`""`/`"true"` = `true`, `"false"` = `false`. Emits `aria-pressed` (suppressing
   * `aria-current`) only when interactive with no `href` and no nested `items`.
   */
  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => (v === null ? undefined : v !== "false"),
      toAttribute: (v: boolean | undefined) => (v === undefined ? null : v ? "" : "false"),
    },
  })
  pressed?: boolean;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ type: Boolean, reflect: true }) pending = false;
  /** Shows a circular icon-slot shimmer placeholder while `pending` is true and no `icon` is set. */
  @property({ type: Boolean, reflect: true, attribute: "has-pending-icon" }) hasPendingIcon = false;
  @property({ type: Boolean, reflect: true }) pinned = false;
  @property({ attribute: "pinned-label" }) pinnedLabel = "Pinned";

  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) =>
        v === null || v === "false" ? false : v === "" || v === "true" ? "unread" : (v as LustrousSidebarBadge),
      toAttribute: (v: unknown) => (!v ? null : v === true || v === "unread" ? "" : String(v)),
    },
  })
  badge: boolean | LustrousSidebarBadge = false;

  @property({ attribute: "badge-label" }) badgeLabel = "";
  /** Inline pill badge label rendered after the truncated label while expanded and not `pending`. */
  @property({ attribute: "pill-badge" }) pillBadge = "";
  /** Placement of the pill badge relative to the label: `"trailing"` (default) or `"inline"`. @default "trailing" */
  @property({ reflect: true, attribute: "badge-placement" }) badgePlacement: LustrousSidebarBadgePlacement = "trailing";
  /** Size forwarded to the generated `<lustrous-badge>`. @default "default" */
  @property({ reflect: true, attribute: "badge-size" }) badgeSize: LustrousBadgeSize = "default";
  /** Variant forwarded to the generated `<lustrous-badge>`. @default "default" */
  @property({ reflect: true, attribute: "badge-variant" }) badgeVariant: LustrousBadgeVariant = "default";
  /** Enables inline row renaming (`<input part="edit-input">`), firing cancelable `lustrous-edit-commit` / `lustrous-edit-cancel`. */
  @property({ type: Boolean, reflect: true }) editing = false;
  /** Initial draft text when entering `editing` mode (defaults to `label`). */
  @property({ attribute: "default-edit-value" }) defaultEditValue?: string;
  /** Maximum character length for inline rename input. @default 128 */
  @property({ type: Number, attribute: "max-edit-length" }) maxEditLength = DEFAULT_MAX_EDIT_LENGTH;
  /** Accessible label for the inline rename `<input>`. @default "Rename {label}" */
  @property({ attribute: "edit-input-label" }) editInputLabel?: string;
  @property({ type: Boolean, attribute: "items-open-on-hover" }) itemsOpenOnHover = false;
  @property() meta = "";
  @property({ reflect: true }) href?: string;
  @property({ reflect: true }) target?: string;
  /** Optional `rel` attribute forwarded to the inner `<a>` (defaults to `"noopener noreferrer"` when `target` is `_blank`). */
  @property({ reflect: true }) rel?: string;
  @property({ attribute: false }) items?: LustrousMenuItem[];
  @property({ attribute: false }) actions?: LustrousMenuItem[];
  @property({ attribute: "actions-label" }) actionsLabel = "More options for {label}";

  @state() private nestOpen = false;
  @state() private actionsOpen = false;
  @state() private hasOpenedActionsMenu = false;
  @state() private actionsInitialFocus: "first" | "last" | "popup" = "popup";
  @state() private hasBadgeSlot = false;
  @state() private hasLeadingSlot = false;
  @state() private editDraft = "";

  private notifiedActionsOpen = false;
  private notifiedItemsOpen = false;
  private prevSidebarCollapsed?: boolean;
  private editBaseline = "";
  private editHasEdited = false;
  private editSettled = false;
  private editSelectedInitial = false;
  private wasEditing = false;
  private shouldRestoreRowFocus = false;

  private readonly editEscapeShortcut = new LustrousShortcutController(this, {
    keys: "Escape",
    enabled: false,
    allowInInput: true,
    phase: "capture",
    priority: 1,
    onTrigger: () => this.cancelEdit(),
  });

  @query("lustrous-tooltip.row-tip") private rowTip?: LustrousTooltip;
  @query(".label") private labelEl?: HTMLElement;
  @query("[part=row]") private rowEl?: HTMLElement;
  @query("[part=edit-input]") private editInputEl?: HTMLInputElement;
  @query("lustrous-icon-button.overflow") private overflowBtn?: LustrousIconButton;
  @query("lustrous-menu.actions") private actionsMenu?: LustrousMenu;

  private get isNonInteractive(): boolean {
    return this.as === "div";
  }

  private get isInlineEditing(): boolean {
    return !this.isNonInteractive && this.editing && !this.sidebarCollapsed;
  }

  private get hasEffectiveActions(): boolean {
    return !this.isNonInteractive && Boolean(this.actions?.length) && !this.pending;
  }

  private get hasEffectiveNest(): boolean {
    return !this.isNonInteractive && Boolean(this.items?.length);
  }

  private syncLightDomSlots(): void {
    this.hasBadgeSlot = hasSlottedContent(this, "badge");
    this.hasLeadingSlot = hasSlottedContent(this, "leading");
  }

  private onBadgeSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="badge"]');
    if (!slot) return;
    this.hasBadgeSlot = hasAssignedSlotNodes(slot);
  };

  private onLeadingSlotChange = (e: Event) => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, 'slot[name="leading"]');
    if (!slot) return;
    this.hasLeadingSlot = hasAssignedSlotNodes(slot);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.syncLightDomSlots();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.nestOpen = false;
    this.actionsOpen = false;
    this.actionsInitialFocus = "popup";
    this.notifiedActionsOpen = false;
    this.notifiedItemsOpen = false;
  }

  private notifyPopupOpenChanges(): void {
    const effectiveActions = this.hasEffectiveActions && !this.isInlineEditing && this.actionsOpen;
    const effectiveItems = this.hasEffectiveNest && !this.isInlineEditing && this.nestOpen;
    if (effectiveActions !== this.notifiedActionsOpen) {
      this.notifiedActionsOpen = effectiveActions;
      this.dispatchEvent(
        new CustomEvent<{ open: boolean }>("lustrous-actions-open-change", {
          detail: { open: effectiveActions },
          bubbles: false,
          composed: false,
        }),
      );
    }
    if (effectiveItems !== this.notifiedItemsOpen) {
      this.notifiedItemsOpen = effectiveItems;
      this.dispatchEvent(
        new CustomEvent<{ open: boolean }>("lustrous-items-open-change", {
          detail: { open: effectiveItems },
          bubbles: false,
          composed: false,
        }),
      );
    }
  }

  private setActionsOpen(next: boolean): void {
    const effective = next && this.hasEffectiveActions && !this.isInlineEditing;
    if (effective) {
      this.hasOpenedActionsMenu = true;
      this.nestOpen = false;
    }
    this.actionsOpen = effective;
    if (!effective) {
      this.actionsInitialFocus = "popup";
    }
    this.notifyPopupOpenChanges();
  }

  private isEventOnOverflow(node: unknown, sourceEvent?: Event): boolean {
    const btn = this.overflowBtn;
    if (!btn) return false;
    if (node instanceof Node && composedContains(btn, node)) return true;
    if (sourceEvent && typeof sourceEvent.composedPath === "function") {
      return sourceEvent.composedPath().includes(btn);
    }
    return false;
  }

  private onNestToggle(e: CustomEvent<{ open: boolean }>): void {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    const next = e.detail.open && this.hasEffectiveNest && !this.isInlineEditing;
    this.nestOpen = next;
    if (next) {
      this.actionsOpen = false;
      this.actionsInitialFocus = "popup";
    }
    this.notifyPopupOpenChanges();
  }

  private onActionsOpenChange = (e: Event): void => {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    const ev = e as CustomEvent<{ open: boolean; reason: string; sourceEvent?: Event }>;
    if (!ev.detail.open) {
      const source = ev.detail.sourceEvent;
      const pressedTrigger =
        ev.detail.reason === "outside-press" &&
        (!(source instanceof MouseEvent) || source.button === 0) &&
        this.isEventOnOverflow(source?.target, source);
      const related = source && "relatedTarget" in source ? (source as FocusEvent).relatedTarget : null;
      const focusedTrigger = ev.detail.reason === "focus-out" && this.isEventOnOverflow(related);
      if (pressedTrigger || focusedTrigger) {
        ev.preventDefault();
        return;
      }
    }
    this.setActionsOpen(ev.detail.open);
  };

  private onActionsToggle(e: CustomEvent<{ open: boolean }>): void {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    this.setActionsOpen(e.detail.open);
  }

  private onOverflowClick = (e: MouseEvent): void => {
    const isActionsOpen = this.hasEffectiveActions && !this.isInlineEditing && this.actionsOpen;
    if (isActionsOpen) {
      this.setActionsOpen(false);
    } else {
      this.actionsInitialFocus = e.detail === 0 ? "first" : "popup";
      this.setActionsOpen(true);
    }
  };

  private onOverflowKeydown = (e: KeyboardEvent): void => {
    const isActionsOpen = this.hasEffectiveActions && !this.isInlineEditing && this.actionsOpen;
    if (isActionsOpen) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.setActionsOpen(false);
        this.overflowBtn?.focus({ preventScroll: true });
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.actionsInitialFocus = "first";
      this.setActionsOpen(true);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.actionsInitialFocus = "last";
      this.setActionsOpen(true);
    }
  };

  private onRowClick(e: MouseEvent): void {
    if (this.disabled || this.isNonInteractive) {
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
    }
  }

  private onEditFrameMouseDown(e: MouseEvent): void {
    if (e.target !== this.editInputEl) {
      e.preventDefault();
      this.editInputEl?.focus({ preventScroll: true });
    }
  }

  private onEditFocus(e: FocusEvent): void {
    if (!this.editSelectedInitial) {
      this.editSelectedInitial = true;
      (e.currentTarget as HTMLInputElement).select();
    }
  }

  private onEditInput(e: Event): void {
    const input = e.currentTarget as HTMLInputElement;
    this.editHasEdited = true;
    const clamped = clampToMaxLength(input.value, Math.max(0, this.maxEditLength));
    if (input.value !== clamped) input.value = clamped;
    this.editDraft = clamped;
  }

  private onEditKeydown(e: KeyboardEvent): void {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.cancelEdit();
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      this.settleEdit(true);
    }
  }

  private onEditBlur(e: FocusEvent): void {
    if (!this.isInlineEditing) return;
    if (e.relatedTarget === null && typeof document !== "undefined" && !document.hasFocus()) {
      return;
    }
    this.settleEdit(false);
  }

  private runEditExit(fromKeyboard: boolean, fn: () => void): void {
    if (this.editSettled) return;
    this.editSettled = true;
    this.shouldRestoreRowFocus = fromKeyboard;
    try {
      fn();
    } finally {
      this.editSettled = false;
    }
  }

  private settleEdit(fromKeyboard: boolean): void {
    this.runEditExit(fromKeyboard, () => {
      const trimmed = this.editDraft.trim();
      const baselineTrimmed = this.editBaseline.trim();
      if (this.editHasEdited && trimmed.length > 0 && trimmed !== baselineTrimmed) {
        this.nestOpen = false;
        this.actionsOpen = false;
        const ev = new CustomEvent("lustrous-edit-commit", {
          detail: { value: trimmed },
          bubbles: false,
          composed: false,
          cancelable: true,
        });
        if (this.dispatchEvent(ev)) this.editing = false;
      } else {
        this.nestOpen = false;
        this.actionsOpen = false;
        const ev = new CustomEvent("lustrous-edit-cancel", {
          bubbles: false,
          composed: false,
          cancelable: true,
        });
        if (this.dispatchEvent(ev)) this.editing = false;
      }
    });
  }

  private cancelEdit(): void {
    this.runEditExit(true, () => {
      this.nestOpen = false;
      this.actionsOpen = false;
      const ev = new CustomEvent("lustrous-edit-cancel", {
        bubbles: false,
        composed: false,
        cancelable: true,
      });
      if (this.dispatchEvent(ev)) this.editing = false;
    });
  }

  private get badgeKind(): LustrousSidebarBadge | undefined {
    return this.badge === true ? "unread" : this.badge || undefined;
  }

  private get leftBadge(): boolean {
    return !!this.badgeKind && (this.pinned || (this.effectiveMobile && this.hasEffectiveActions));
  }

  private trailingReserve(): number {
    const hasActions = this.hasEffectiveActions;
    const badge = this.badgeKind;
    if (!(badge || this.pinned || hasActions)) return 0;
    const mobile = this.effectiveMobile;
    const compact = this.effectiveCompactPanel;
    const leftBadge = this.leftBadge ? (badge === "unread" ? BADGE_DOT : BADGE_ICON) + GAP : 0;
    const slotInset = mobile ? 0 : compact ? SLOT_INSET_COMPACT : GAP;
    const slotWidth = mobile ? TRAILING_SLOT_MOBILE : compact ? TRAILING_SLOT_COMPACT : TRAILING_SLOT;
    return slotInset + leftBadge + slotWidth + GAP;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const nowEditing = this.isInlineEditing;
    const hrefPresenceChanged =
      changed.has("href") && (changed.get("href") !== undefined) !== (this.href !== undefined);
    const itemsPresenceChanged =
      changed.has("items") &&
      Boolean((changed.get("items") as LustrousMenuItem[] | undefined)?.length) !== Boolean(this.items?.length);
    if (
      !isServer &&
      this.isConnected &&
      !this.hasAttribute("defer-hydration") &&
      ((!this.hasUpdated && !this.arrivedWithShadowRoot) ||
        (this.hasUpdated &&
          ((this.wasEditing && !nowEditing) || hrefPresenceChanged || changed.has("as") || itemsPresenceChanged)))
    ) {
      this.syncLightDomSlots();
    }
    if (this.prevSidebarCollapsed !== undefined && this.prevSidebarCollapsed !== this.sidebarCollapsed) {
      this.nestOpen = false;
      this.actionsOpen = false;
    }
    this.prevSidebarCollapsed = this.sidebarCollapsed;
    if (!this.hasEffectiveActions) {
      this.actionsOpen = false;
      this.hasOpenedActionsMenu = false;
    }
    if (!this.hasEffectiveNest) {
      this.nestOpen = false;
    }
    if (nowEditing && !this.wasEditing) {
      const maxLen = Math.max(0, this.maxEditLength);
      this.editBaseline = clampToMaxLength(this.defaultEditValue ?? this.label, maxLen);
      this.editDraft = this.editBaseline;
      this.editHasEdited = false;
      this.editSettled = false;
      this.editSelectedInitial = false;
      this.nestOpen = false;
      this.actionsOpen = false;
    }
    if (this.actionsOpen && this.hasEffectiveActions && !nowEditing) {
      this.hasOpenedActionsMenu = true;
    } else if (this.actionsInitialFocus !== "popup") {
      this.actionsInitialFocus = "popup";
    }
    this.editEscapeShortcut.setEnabled(nowEditing);
    const r = this.trailingReserve();
    setHostVar(this, "--_lustrous-reserve", r ? `${r}px` : undefined);
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (!isServer && this.isConnected && !this.arrivedWithShadowRoot && !this.hasAttribute("defer-hydration")) {
      const badgeSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="badge"]');
      if (badgeSlot) this.hasBadgeSlot = hasAssignedSlotNodes(badgeSlot);
      const leadingSlot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="leading"]');
      if (leadingSlot) this.hasLeadingSlot = hasAssignedSlotNodes(leadingSlot);
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const nowEditing = this.isInlineEditing;
    if (nowEditing && !this.wasEditing) {
      this.wasEditing = true;
      const input = this.editInputEl;
      if (this.actionsMenu) this.actionsMenu.returnFocus = input ?? null;
      const menuPopoverOpen = Boolean(this.actionsMenu?.shadowRoot?.querySelector(".menu:popover-open"));
      if (menuPopoverOpen && this.actionsMenu) {
        this.actionsMenu.open = false;
        void this.actionsMenu.updateComplete.then(() => {
          if (this.isInlineEditing && this.editInputEl?.isConnected) {
            if (this.shadowRoot?.activeElement !== this.editInputEl) {
              this.editInputEl.focus({ preventScroll: true });
            }
            this.editInputEl.select();
            this.editSelectedInitial = true;
          }
        });
      } else if (input) {
        input.focus({ preventScroll: true });
        input.select();
        this.editSelectedInitial = true;
      }
    } else if (!nowEditing && this.wasEditing) {
      this.wasEditing = false;
      if (this.actionsMenu) this.actionsMenu.returnFocus = null;
      if (this.shouldRestoreRowFocus) {
        this.shouldRestoreRowFocus = false;
        const focusRow = () => {
          if (!this.isInlineEditing && !this.sidebarCollapsed && this.rowEl?.isConnected) {
            this.rowEl.focus({ preventScroll: true });
            if (this.shadowRoot?.activeElement !== this.rowEl) {
              requestAnimationFrame(() => {
                if (!this.isInlineEditing && !this.sidebarCollapsed && this.rowEl?.isConnected) {
                  this.rowEl.focus({ preventScroll: true });
                }
              });
            }
          }
        };
        if (this.rowTip) void this.rowTip.updateComplete.then(focusRow);
        else focusRow();
      }
    }
    if (this.rowTip) {
      const nextTrunc = this.sidebarCollapsed ? null : (this.labelEl ?? null);
      const nextAnchor = this.rowEl ?? null;
      if (this.rowTip.truncationTarget !== nextTrunc) this.rowTip.truncationTarget = nextTrunc;
      if (this.rowTip.anchor !== nextAnchor) this.rowTip.anchor = nextAnchor;
    }
    this.notifyPopupOpenChanges();
  }

  private cachedLabelForDir?: string;
  private cachedEstimatedLabelDir?: ReturnType<typeof estimateProseDirection>;
  private cachedLabelForTokens?: string;
  private cachedTokenDir?: ReturnType<typeof resolveDirection>;
  private cachedLabelTokens?: ReturnType<typeof renderIsolatedTechnicalTokens>;

  private getMemoizedLabelDir(label: string): ReturnType<typeof resolveDirection> {
    if (this.cachedLabelForDir !== label) {
      this.cachedLabelForDir = label;
      this.cachedEstimatedLabelDir = estimateProseDirection(label);
    }
    return resolveDirection(this.cachedEstimatedLabelDir!);
  }

  private getMemoizedLabelTokens(
    label: string,
    dir: ReturnType<typeof resolveDirection>,
  ): ReturnType<typeof renderIsolatedTechnicalTokens> {
    if (this.cachedLabelForTokens === label && this.cachedTokenDir === dir) {
      return this.cachedLabelTokens!;
    }
    const tokens = renderIsolatedTechnicalTokens(label, dir);
    this.cachedLabelForTokens = label;
    this.cachedTokenDir = dir;
    this.cachedLabelTokens = tokens;
    return tokens;
  }

  private renderBadge(badge: LustrousSidebarBadge, cls: string): TemplateResult {
    const label = this.badgeLabel;
    const outer = label ? "" : `badge ${cls}`;
    const indicator =
      badge === "unread"
        ? html`<lustrous-badge-indicator class="${outer} ${label ? "labelled" : ""}"></lustrous-badge-indicator>`
        : html`<span class="status ${badge} ${outer}" aria-hidden="true"
            >${badge === "needs-input"
              ? renderIcon("flag", "xs")
              : html`<lustrous-spinner size="xs" speed="slow" tone="default"></lustrous-spinner>`}</span
          >`;
    return label
      ? html`<lustrous-tooltip class="badge ${cls}" content=${label}>${indicator}</lustrous-tooltip>`
      : indicator;
  }

  private renderInlineEdit(mobile: boolean): TemplateResult {
    const dir = estimateProseDirection(this.editDraft);
    const maxLen = Math.max(0, this.maxEditLength);
    return html`<div class="edit-frame" @mousedown=${this.onEditFrameMouseDown}>
      ${this.icon
        ? html`<span class="icon" aria-hidden="true">${renderIcon(this.icon, mobile ? "m" : "s")}</span>`
        : nothing}
      <input
        part="edit-input"
        class="edit-input"
        type="text"
        autocomplete="off"
        enterkeyhint="done"
        maxlength=${maxLen}
        aria-label=${this.editInputLabel ?? `Rename ${this.label}`}
        dir=${dir === "neutral" ? nothing : dir}
        .value=${this.editDraft}
        @focus=${this.onEditFocus}
        @input=${this.onEditInput}
        @keydown=${this.onEditKeydown}
        @blur=${this.onEditBlur}
      />
    </div>`;
  }

  protected override render() {
    const isNonInteractive = this.isNonInteractive;
    const isEditing = this.isInlineEditing;
    const hasActions = this.hasEffectiveActions;
    const hasNest = this.hasEffectiveNest;
    const isActionsOpen = hasActions && !isEditing && this.actionsOpen;
    const isItemsOpen = hasNest && !isEditing && this.nestOpen;
    const badge = this.badgeKind;
    const leftBadge = badge && this.leftBadge;
    const rightBadge = badge && !this.leftBadge;
    const mobile = this.effectiveMobile;
    const hasTrailing = !!badge || this.pinned || hasActions;
    const isTrailingInteractive = hasActions || Boolean(this.badgeLabel && (leftBadge || rightBadge));
    const reserve = this.trailingReserve();
    const hasVisiblePill = !this.pending && (Boolean(this.pillBadge) || this.hasBadgeSlot);
    const hasInlineBadge = hasVisiblePill && this.badgePlacement === "inline";
    const pillBadgeDescription =
      this.pillBadge && !this.hasBadgeSlot && !this.pending && !this.sidebarCollapsed ? this.pillBadge : undefined;

    const descriptionParts = [
      this.pinned ? this.pinnedLabel : undefined,
      badge && this.badgeLabel ? this.badgeLabel : undefined,
      pillBadgeDescription,
      this.meta || undefined,
    ].filter((p): p is string => Boolean(p));
    const descriptionText = descriptionParts.join(", ");
    const describedBy = descriptionText ? "badge-desc" : nothing;

    const tipDisabled =
      isEditing ||
      isItemsOpen ||
      (!this.sidebarCollapsed &&
        (mobile || this.pending || isActionsOpen || (this.itemsOpenOnHover && hasNest)));

    const labelDir = this.getMemoizedLabelDir(this.label);
    const renderedLabel = this.label
      ? html`<bdi dir=${labelDir}>${this.getMemoizedLabelTokens(this.label, labelDir)}</bdi>`
      : this.label;

    const iconNode = this.icon
      ? html`<span class="icon ${this.pending ? "muted" : ""}">${renderIcon(this.icon, "s")}</span>`
      : this.pending && this.hasPendingIcon
        ? html`<span class="icon"><span part="pending-icon" class="glimmer pending-icon" aria-hidden="true"></span></span>`
        : nothing;

    const content = html`
      ${iconNode}
      <span class="leading" aria-hidden="true" ?hidden=${this.sidebarCollapsed || !this.hasLeadingSlot}>
        <slot name="leading" @slotchange=${this.onLeadingSlotChange}></slot>
      </span>
      <span class="label-track ${hasInlineBadge ? "inline" : ""}">
        <span class="label"
          >${this.pending ? html`<span part="glimmer" class="glimmer" aria-hidden="true"></span>` : renderedLabel}</span
        >
        <span
          class="pill-badge"
          ?hidden=${!hasVisiblePill}
          aria-hidden=${this.pillBadge && !this.hasBadgeSlot ? "true" : nothing}
        >
          <slot name="badge" @slotchange=${this.onBadgeSlotChange}>
            ${this.pillBadge
              ? html`<lustrous-badge size=${this.badgeSize} variant=${this.badgeVariant}>${this.pillBadge}</lustrous-badge>`
              : nothing}
          </slot>
        </span>
      </span>
      ${this.meta ? html`<span class="meta" aria-hidden="true">${this.meta}</span>` : nothing}
      ${this.sidebarCollapsed && badge === "unread" && !this.pending
        ? html`<lustrous-badge-indicator class="collapsed-unread"></lustrous-badge-indicator>`
        : nothing}
    `;

    const pendingAttr = this.pending ? "true" : nothing;
    const cls = `row state-layer focus-ring ${this.active ? "active" : ""} ${isItemsOpen ? "nest-open" : ""} ${reserve && !this.sidebarCollapsed ? "reserve" : ""}`;
    const ariaPressed =
      !isNonInteractive && this.href === undefined && !hasNest && this.pressed !== undefined
        ? String(this.pressed)
        : nothing;
    const current = !isNonInteractive && this.active && ariaPressed === nothing ? "page" : nothing;
    const slot = hasNest ? "trigger" : nothing;
    const interactiveAriaLabel = this.pending && this.label ? this.label : nothing;
    const nonInteractiveAriaLabel = this.pending && this.label && this.getAttribute("role") ? this.label : nothing;

    const primary = isNonInteractive
      ? html`<div
          part="row"
          class="row non-interactive ${this.active ? "active" : ""} ${reserve && !this.sidebarCollapsed ? "reserve" : ""}"
          data-pending=${pendingAttr}
          aria-describedby=${describedBy}
          aria-label=${nonInteractiveAriaLabel}
          @click=${this.onRowClick}
        >
          ${content}
        </div>`
      : this.href !== undefined && !hasNest
        ? html`<a
            part="row"
            class=${cls}
            href=${ifDefined(this.disabled ? undefined : sanitizeHref(this.href))}
            target=${ifDefined(this.target)}
            rel=${ifDefined(resolveLinkRel(this.target, this.rel))}
            data-pending=${pendingAttr}
            aria-current=${current}
            aria-describedby=${describedBy}
            aria-disabled=${this.disabled ? "true" : nothing}
            aria-label=${interactiveAriaLabel}
            role=${this.disabled ? "link" : nothing}
            @click=${this.onRowClick}
            >${content}</a
          >`
        : html`<button
            part="row"
            slot=${slot}
            class=${cls}
            type="button"
            data-pending=${pendingAttr}
            aria-current=${current}
            aria-pressed=${ariaPressed}
            aria-describedby=${describedBy}
            ?disabled=${this.disabled}
            aria-label=${interactiveAriaLabel}
            @click=${this.onRowClick}
          >
            ${content}
          </button>`;

    const labelledPrimary = isNonInteractive
      ? primary
      : html`<lustrous-tooltip
          class="row-tip"
          content=${this.label}
          side="right"
          delay="0"
          ?disabled=${tipDisabled}
          ?only-when-truncated=${!this.sidebarCollapsed}
          .truncationTarget=${this.sidebarCollapsed ? null : (this.labelEl ?? null)}
          .anchor=${this.rowEl ?? null}
        >
          ${hasNest
            ? html`<lustrous-menu
                class="nest"
                side="inline-end"
                align="start"
                max-height="available"
                label=${this.label}
                ?open=${isItemsOpen}
                .items=${this.items ?? []}
                ?open-on-hover=${this.itemsOpenOnHover && !this.sidebarCollapsed}
                hover-open-delay="0"
                hover-close-delay=${NESTED_HOVER_CLOSE_DELAY}
                @lustrous-toggle=${this.onNestToggle}
                >${primary}</lustrous-menu
              >`
            : primary}
        </lustrous-tooltip>`;

    const resolvedActionsLabel = this.actionsLabel.replace("{label}", this.label);

    return html`<div class="shell ${hasActions && !isEditing ? "has-actions" : ""} ${isActionsOpen ? "actions-open" : ""}">
      ${isEditing ? this.renderInlineEdit(mobile) : labelledPrimary}
      ${hasTrailing
        ? html`<span
            class="trailing ${!isTrailingInteractive ? "passthrough" : ""} ${isEditing ? "editing-hidden" : ""}"
            ?inert=${this.sidebarCollapsed || isEditing}
            aria-hidden=${isEditing ? "true" : nothing}
          >
            ${leftBadge ? this.renderBadge(badge, "") : nothing}
            <span class="slot">
              ${rightBadge ? this.renderBadge(badge, "swap") : nothing}
              ${this.pinned ? html`<span class="pin swap" aria-hidden="true">${renderIcon("pin", "xs")}</span>` : nothing}
              ${hasActions
                ? html`<lustrous-icon-button
                      class="overflow"
                      size=${mobile ? "s" : "xs"}
                      icon=${mobile && this.pinned && !isActionsOpen ? "pin" : "moreVert"}
                      aria-haspopup="menu"
                      aria-expanded=${isActionsOpen ? "true" : "false"}
                      aria-label=${resolvedActionsLabel}
                      @click=${this.onOverflowClick}
                      @keydown=${this.onOverflowKeydown}
                    ></lustrous-icon-button>
                    ${this.hasOpenedActionsMenu
                      ? html`<lustrous-menu
                          class="actions"
                          side="bottom"
                          align="start"
                          .anchor=${this.overflowBtn ?? null}
                          label=${resolvedActionsLabel}
                          initial-focus-target=${this.actionsInitialFocus}
                          ?open=${isActionsOpen}
                          .returnFocus=${this.editInputEl ?? null}
                          .items=${this.actions ?? []}
                          @lustrous-open-change=${this.onActionsOpenChange}
                          @lustrous-toggle=${this.onActionsToggle}
                        ></lustrous-menu>`
                      : nothing}`
                : nothing}
            </span>
          </span>`
        : nothing}
      ${describedBy !== nothing ? html`<span id="badge-desc" hidden>${descriptionText}</span>` : nothing}
    </div>`;
  }
}

/**
 * `<lustrous-sidebar-drawer>` — Modal slide-in navigation drawer for compact app shells (`< 960px`).
 *
 * Extends `<lustrous-modal>` with `static override managesShortcutScope = false` so application
 * navigation shortcuts remain available, stamps `data-lustrous-sidebar-drawer=""` and
 * `data-lustrous-prose-direction-reset=""` on `<dialog part="dialog">`, supports `dialog-role`
 * and `.returnFocus = false`, plays LTR/RTL enter and exit motion, emits
 * `lustrous-open-change-complete`, and intercepts `<lustrous-sidebar>` collapse requests inside
 * the drawer to dismiss the drawer (`reason: "dismiss"`).
 *
 * @slot - Drawer content, typically a `<lustrous-sidebar>`.
 * @slot trigger - Optional trigger element that opens the drawer on click.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>` (cancelable).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` after opening or closing.
 * @fires lustrous-open-change-complete - `CustomEvent<{ open: boolean }>` after the enter or exit transition settles.
 * @csspart dialog - The native `<dialog>`.
 * @csspart viewport - The full-height drawer viewport.
 * @csspart panel - The sliding drawer surface.
 */
@customElement("lustrous-sidebar-drawer")
export class LustrousSidebarDrawer extends LustrousModal {
  protected static override managesShortcutScope = false;

  static override styles = [
    ...[LustrousModal.styles].flat(),
    css`
      .viewport {
        align-items: stretch;
        justify-content: flex-start;
        padding: 0;
      }
      dialog[open] .viewport,
      dialog[data-ending-style] .viewport,
      :host([full-screen]) dialog[open] .viewport,
      :host([full-screen]) dialog[data-ending-style] .viewport {
        animation: none;
      }
      dialog[open]::backdrop {
        animation-duration: 400ms;
        animation-timing-function: cubic-bezier(0.25, 0.8, 0.25, 1);
      }
      dialog[data-ending-style]::backdrop {
        animation-duration: var(--lustrous-duration-medium250);
        animation-timing-function: var(--lustrous-easing-standard-neutral);
      }
      .panel {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        width: min(320px, 85vw);
        height: 100%;
        overflow: hidden;
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        pointer-events: auto;
      }
      dialog[open] .panel {
        animation: lustrous-drawer-in 400ms cubic-bezier(0.25, 0.8, 0.25, 1);
      }
      :host(:dir(rtl)) dialog[open] .panel {
        animation-name: lustrous-drawer-in-rtl;
      }
      dialog[data-ending-style] .panel {
        animation: lustrous-drawer-out var(--lustrous-duration-medium250) var(--lustrous-easing-standard-neutral)
          forwards;
        pointer-events: none;
      }
      :host(:dir(rtl)) dialog[data-ending-style] .panel {
        animation-name: lustrous-drawer-out-rtl;
      }
      @keyframes lustrous-drawer-in {
        from {
          transform: translateX(-100%);
        }
      }
      @keyframes lustrous-drawer-in-rtl {
        from {
          transform: translateX(100%);
        }
      }
      @keyframes lustrous-drawer-out {
        to {
          transform: translateX(-100%);
        }
      }
      @keyframes lustrous-drawer-out-rtl {
        to {
          transform: translateX(100%);
        }
      }
      ::slotted(lustrous-sidebar) {
        --_lustrous-sidebar-width: 100%;
        --_lustrous-sidebar-collapsed-width: 100%;
        flex: 1 1 auto;
        min-height: 0;
      }
      @media (prefers-reduced-motion: reduce) {
        dialog[open] .panel,
        :host(:dir(rtl)) dialog[open] .panel,
        dialog[data-ending-style] .panel,
        :host(:dir(rtl)) dialog[data-ending-style] .panel,
        dialog[open]::backdrop,
        dialog[data-ending-style]::backdrop {
          animation: none;
        }
      }
      @media (forced-colors: active) {
        .panel {
          border-inline-end: 1px solid CanvasText;
        }
      }
    `,
  ];

  protected override getEnterDurationMs(): number {
    return prefersReducedMotion() ? 0 : 400;
  }

  protected override getExitDurationMs(): number {
    return prefersReducedMotion() ? 0 : 250;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("lustrous-sidebar-collapse-request", this.onSidebarCollapseRequest);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("lustrous-sidebar-collapse-request", this.onSidebarCollapseRequest);
  }

  private onSidebarCollapseRequest = (e: Event): void => {
    if ((e.target as Element | null)?.localName !== "lustrous-sidebar" || !this.open) return;
    e.preventDefault();
    this.requestClose("dismiss");
  };

  private onDrawerDefaultSlotChange = (e: Event): void => {
    if (!this.isConnected) return;
    const slot = resolveLiveSlot(this, e, "slot:not([name])");
    if (!slot) return;
    reconnectProseScopes(slot.assignedElements({ flatten: true }));
  };

  protected override render() {
    return html`<slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
      <dialog
        part="dialog"
        role=${this.dialogRole}
        tabindex="-1"
        aria-modal=${this.open ? "true" : nothing}
        data-lustrous-shortcut-scope=""
        data-lustrous-sidebar-drawer=""
        data-lustrous-prose-direction-reset=""
        aria-label=${this.label || nothing}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
        @pointerdown=${this.onPointerDown}
        @click=${this.onClick}
      >
        <div part="viewport" class="viewport">
          <div part="panel" class="panel"><slot @slotchange=${this.onDrawerDefaultSlotChange}></slot></div>
        </div>
      </dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-sidebar": LustrousSidebar;
    "lustrous-sidebar-collapse": LustrousSidebarCollapse;
    "lustrous-sidebar-icon-button": LustrousSidebarIconButton;
    "lustrous-sidebar-group": LustrousSidebarGroup;
    "lustrous-sidebar-header": LustrousSidebarHeader;
    "lustrous-sidebar-nav": LustrousSidebarNav;
    "lustrous-sidebar-scroll-area": LustrousSidebarScrollArea;
    "lustrous-sidebar-section": LustrousSidebarSection;
    "lustrous-sidebar-message": LustrousSidebarMessage;
    "lustrous-sidebar-footer": LustrousSidebarFooter;
    "lustrous-sidebar-item": LustrousSidebarItem;
    "lustrous-sidebar-drawer": LustrousSidebarDrawer;
  }
  interface HTMLElementEventMap {
    "lustrous-actions-open-change": CustomEvent<{ open: boolean }>;
    "lustrous-items-open-change": CustomEvent<{ open: boolean }>;
    "lustrous-edit-commit": CustomEvent<{ value: string }>;
    "lustrous-edit-cancel": CustomEvent<void>;
  }
}
