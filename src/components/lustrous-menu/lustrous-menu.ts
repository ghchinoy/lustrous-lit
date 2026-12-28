import { css, html, isServer, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { DocumentListenersController } from "../../internal/document-listeners.js";
import {
  autoPosition,
  composedContains,
  floatingResetCss,
  type FloatingAlign,
  type FloatingCollisionAvoidance,
  type FloatingSide,
} from "../../internal/floating.js";
import { HOVER_BRIDGE_MS, HoverIntentController } from "../../internal/hover-intent.js";
import { expandInCss } from "../../internal/motion.js";
import { setHostVar, toCss } from "../../internal/style-gen.js";
import { resolveLinkRel, sanitizeHref } from "../../internal/url.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousMediaController } from "../../theme/media.js";
import { LustrousShortcutScopeController } from "../../internal/shortcut-scope.js";
import { lustrousBase, lustrousSelectionIndicator, lustrousType } from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import "../lustrous-badge/lustrous-badge.js";
import type { LustrousBackground } from "../lustrous-box/lustrous-box.js";
import { arrowBack } from "../../icons/arrowBack.js";
import { check } from "../../icons/check.js";
import { checkSmall } from "../../icons/checkSmall.js";
import { chevronRight } from "../../icons/chevronRight.js";
import { remove } from "../../icons/remove.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";

registerCoreLustrousIcons({ arrowBack, check, checkSmall, chevronRight, remove });
import "../lustrous-switch/lustrous-switch.js";
import "../lustrous-tooltip/lustrous-tooltip.js";
import type { LustrousTooltip, LustrousTooltipSide } from "../lustrous-tooltip/lustrous-tooltip.js";

export interface LustrousMenuItemBase {
  id?: string;
  label: string;
  /** Accessible name when it should say more than the visible `label` (rendered as `aria-label`). */
  ariaLabel?: string;
  description?: string;
  /** Clamp the description to 1–3 lines (`"none"` = no clamp). @default 1 */
  descriptionMaxLines?: 1 | 2 | 3 | "none";
  /** Small pill badge after the label (e.g. "New"), rendered as a `<lustrous-badge>`. */
  badge?: string;
  /** Visual tone of `badge`: `"neutral"` (default) or `"accent"` (`accent-container` fill with `on-surface` label). */
  badgeTone?: "neutral" | "accent";
  icon?: LustrousIconName;
  /** Without an `icon`, keep the 16px leading check slot so the label aligns with selection items. */
  reserveLeadingSpace?: boolean;
  trailingIcon?: LustrousIconName;
  /** When `trailingIcon` shows: `"always"` or `"interaction"` (hidden until hovered or focused). @default "always" */
  trailingIconVisibility?: "always" | "interaction";
  /** Custom trailing content rendered before toggle switches/checkboxes, shortcuts, or chevrons. */
  trailingContent?: unknown;
  /** Optional semantic background token for highlighting a menu item row. */
  background?: LustrousBackground;
  shortcut?: string;
  disabled?: boolean;
  /** Tooltip text rendered in a `<lustrous-tooltip>` on the `inline-end` side of the item (including when `disabled`). */
  tooltip?: string;
}

export interface LustrousMenuActionItem extends LustrousMenuItemBase {
  type: "action";
  /** Forwarded as `aria-haspopup` for actions that open another popup such as a dialog. */
  ariaHasPopup?: "false" | "true" | "menu" | "listbox" | "tree" | "grid" | "dialog";
  destructive?: boolean;
  /** Whether activating this item closes the menu. @default true */
  closeOnClick?: boolean;
  onClick?: (event: Event) => void;
}

export interface LustrousMenuLinkItem extends LustrousMenuItemBase {
  type: "link";
  href: string;
  target?: string;
  rel?: string;
  /** Whether activating the link closes the menu. @default true */
  closeOnClick?: boolean;
  /** Marks the current page (`aria-current="page"` and selected background). Ignored when disabled. */
  active?: boolean;
  /** Explicit `aria-current` token for navigation links. `ariaCurrent: "page"` activates the link unless `active` is explicitly `false`. Ignored when disabled. */
  ariaCurrent?: "page" | "step" | "location" | "date" | "time" | "true" | "false";
  onClick?: (event: Event) => void;
}

export interface LustrousMenuSelectionItem extends LustrousMenuItemBase {
  type: "selection";
  selectionType: "single" | "multi";
  selected: boolean;
  onSelect?: (selected: boolean, id?: string) => void;
}

export interface LustrousMenuToggleItem extends LustrousMenuItemBase {
  type: "toggle";
  /** @default "switch" */
  control?: "switch" | "checkbox";
  /** Whether activating the toggle closes the menu. @default false */
  closeOnClick?: boolean;
  checked: boolean;
  /** Mixed state (`aria-checked="mixed"`). */
  partial?: boolean;
  onChange?: (checked: boolean, id?: string) => void;
}

export interface LustrousMenuSubmenuItem extends Omit<LustrousMenuItemBase, "shortcut"> {
  type: "submenu";
  /** Starts open by default (opens flyout on desktop, or drills in immediately on mobile viewports). */
  defaultOpen?: boolean;
  /**
   * Callback fired on interactive open and close transitions for this submenu (desktop flyout or
   * mobile drill-down, including interactive root menu dismissal).
   * Deduplicated per transition; does not fire on controlled root `open = false` flips, disconnect,
   * item removal, or viewport resize.
   */
  onOpenChange?: (open: boolean) => void;
  items: LustrousMenuItem[];
}

export interface LustrousMenuHeaderItem {
  type: "header";
  id?: string;
  label: string;
}

export interface LustrousMenuSectionItem {
  type: "section";
  id?: string;
  label?: string;
  items: LustrousMenuItem[];
}

export interface LustrousMenuDividerItem {
  type: "divider";
  id?: string;
}

export type LustrousMenuItem =
  | LustrousMenuActionItem
  | LustrousMenuLinkItem
  | LustrousMenuSelectionItem
  | LustrousMenuToggleItem
  | LustrousMenuSubmenuItem
  | LustrousMenuHeaderItem
  | LustrousMenuSectionItem
  | LustrousMenuDividerItem;

/** Row density mode for `<lustrous-menu>` and its nested submenus. */
export type LustrousMenuDensity = "responsive" | "compact";

/** Surface material for `<lustrous-menu>` and its nested submenus. */
export type LustrousMenuSurface = "default" | "glass";

/** Positioning collision-avoidance setting for `<lustrous-menu>`. */
export type LustrousMenuCollisionAvoidance = "flip" | "none" | FloatingCollisionAvoidance;

/** Reason `<lustrous-menu>` requested an open-state change. */
export type LustrousMenuOpenChangeReason =
  | "trigger-press"
  | "trigger-hover"
  | "outside-press"
  | "escape-key"
  | "item-press"
  | "focus-out"
  | "sibling-open"
  | "anchor-hidden"
  | "imperative";

/** Detail of cancelable `lustrous-open-change`, dispatched before `<lustrous-menu>` updates `open`. */
export type LustrousMenuOpenChangeEvent = CustomEvent<{
  open: boolean;
  reason: LustrousMenuOpenChangeReason;
  sourceEvent?: Event;
}>;

/** Detail of `lustrous-select`. `value` is the requested selected/checked state for selection and toggle items. */
export type LustrousMenuSelectEvent = CustomEvent<{
  item: LustrousMenuItem;
  id?: string;
  value?: boolean;
}>;

/** Detail of `lustrous-submenu-open-change`, fired on interactive submenu open or close transitions. */
export type LustrousMenuSubmenuOpenChangeEvent = CustomEvent<{
  id?: string;
  label: string;
  open: boolean;
}>;

type InteractiveItem = Exclude<
  LustrousMenuItem,
  LustrousMenuHeaderItem | LustrousMenuSectionItem | LustrousMenuDividerItem
>;

const LUSTROUS_MENU_OPENED_EVENT = "lustrous-menu-opened";
const TABINDEX_INT_PATTERN = /^-?\d+$/;
const MENU_ITEM_ROLE_SELECTOR = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';
const TABBABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]:not([contenteditable="false"])',
].join(", ");
const HIDDEN_SCOPE_ATTRS = ["hidden", "class", "style"];
const POSITION_PROPS = [
  "alignOffset",
  "side",
  "align",
  "offset",
  "minWidth",
  "width",
  "maxHeight",
  "collisionAvoidance",
  "anchor",
  "density",
  "inheritedDensity",
] as const;

function parentInFlatTree(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) return node.assignedSlot;
  if (node.parentNode) return node.parentNode;
  if (node instanceof ShadowRoot) return node.host;
  return null;
}

function isNodeInSubtree(root: Node, node: Node): boolean {
  if (node === root || composedContains(root, node)) return true;
  for (let n: Node | null = node; n; n = parentInFlatTree(n)) {
    if (n === root) return true;
  }
  return false;
}

function findAncestorAttr<T extends string>(el: Element, attr: string, allowed: readonly T[]): T | undefined {
  const doc = el.ownerDocument;
  for (let n: Node | null = el; n && n !== doc; n = parentInFlatTree(n)) {
    if (n instanceof Element) {
      const value = n.getAttribute(attr);
      if (value !== null && (allowed as readonly string[]).includes(value)) {
        return value as T;
      }
    }
  }
  return undefined;
}

function isHiddenInFlatTree(node: Node | null): boolean {
  if (!node || !node.isConnected) return true;
  const doc = node.ownerDocument;
  for (let n: Node | null = node; n && n !== doc; n = parentInFlatTree(n)) {
    if (n instanceof HTMLElement && (n.hidden || getComputedStyle(n).display === "none")) return true;
  }
  return false;
}

function getValidAnchorFocusTarget(anchorElement: Element | null | undefined): HTMLElement | null {
  if (!(anchorElement instanceof HTMLElement)) return null;
  if (
    !anchorElement.isConnected ||
    anchorElement.hasAttribute("disabled") ||
    anchorElement.getAttribute("aria-disabled") === "true" ||
    anchorElement.getAttribute("contenteditable") === "false"
  ) {
    return null;
  }
  const tabIndexAttr = anchorElement.getAttribute("tabindex")?.trim() ?? "";
  if (
    anchorElement.tabIndex >= 0 ||
    TABINDEX_INT_PATTERN.test(tabIndexAttr) ||
    anchorElement.hasAttribute("contenteditable") ||
    Boolean(anchorElement.shadowRoot?.delegatesFocus)
  ) {
    return anchorElement;
  }
  return null;
}

function isInsideClosedDetails(element: HTMLElement): boolean {
  let details = element.parentElement?.closest("details") ?? null;
  while (details) {
    if (!details.open) {
      const summary = element.closest("summary");
      if (!summary || summary.parentElement !== details) return true;
    }
    details = details.parentElement?.closest("details") ?? null;
  }
  return false;
}

function isOwnInertOrAriaHidden(candidate: HTMLElement, anchorElement: HTMLElement | null): boolean {
  const doc = candidate.ownerDocument;
  for (let n: Node | null = candidate; n && n !== doc; n = parentInFlatTree(n)) {
    if (!(n instanceof Element)) continue;
    if (n.hasAttribute("inert")) return true;
    if (n.getAttribute("aria-hidden") === "true") {
      if (!anchorElement || !composedContains(n, anchorElement)) return true;
    }
  }
  return false;
}

function hasDisabledDelegatingHost(candidate: HTMLElement): boolean {
  let root = candidate.getRootNode();
  while (root instanceof ShadowRoot) {
    const host = root.host;
    if (
      host instanceof HTMLElement &&
      root.delegatesFocus &&
      (host.getAttribute("tabindex") === "-1" || host.hasAttribute("disabled"))
    ) {
      return true;
    }
    root = host.getRootNode();
  }
  return false;
}

function isTabbableCandidate(candidate: HTMLElement, anchorElement: HTMLElement | null = null): boolean {
  if (
    !candidate.matches(TABBABLE_SELECTOR) ||
    candidate.tabIndex < 0 ||
    candidate.matches(":disabled") ||
    hasDisabledDelegatingHost(candidate) ||
    isOwnInertOrAriaHidden(candidate, anchorElement) ||
    isInsideClosedDetails(candidate) ||
    isHiddenInFlatTree(candidate)
  ) {
    return false;
  }
  return getComputedStyle(candidate).visibility !== "hidden";
}

function collectComposedElements(root: Node, excluded: ReadonlyArray<Node | null>, out: HTMLElement[]): void {
  if (excluded.includes(root)) return;
  if (root instanceof HTMLElement) {
    if (root.hidden || root.hasAttribute("inert")) return;
    out.push(root);
    if (root.shadowRoot) {
      collectComposedElements(root.shadowRoot, excluded, out);
      return;
    }
  }
  if (root instanceof HTMLSlotElement) {
    const assigned = root.assignedNodes({ flatten: true });
    if (assigned.length > 0) {
      for (const n of assigned) collectComposedElements(n, excluded, out);
      return;
    }
  }
  for (let child = root.firstChild; child; child = child.nextSibling) {
    collectComposedElements(child, excluded, out);
  }
}

function hasNextTabbableInside(container: HTMLElement | null, activeElement: Node | null): boolean {
  if (!container || !(activeElement instanceof HTMLElement) || !composedContains(container, activeElement)) {
    return false;
  }
  const elements: HTMLElement[] = [];
  collectComposedElements(container, [], elements);
  const startIdx = elements.indexOf(activeElement);
  if (startIdx === -1) return false;
  const skipMenuItems = activeElement === container || activeElement.matches(MENU_ITEM_ROLE_SELECTOR);
  for (let i = startIdx + 1; i < elements.length; i++) {
    const candidate = elements[i]!;
    if (skipMenuItems && candidate.matches(MENU_ITEM_ROLE_SELECTOR)) continue;
    if (isTabbableCandidate(candidate)) return true;
  }
  return false;
}

function getTabbableElementsInside(container: HTMLElement | null): HTMLElement[] {
  if (!container || !container.isConnected || isHiddenInFlatTree(container) || isOwnInertOrAriaHidden(container, null)) {
    return [];
  }
  const elements: HTMLElement[] = [];
  collectComposedElements(container, [], elements);
  const result: HTMLElement[] = [];
  for (const candidate of elements) {
    if (candidate === container) continue;
    if (isTabbableCandidate(candidate)) result.push(candidate);
  }
  return result;
}

function isFocusableInSubtree(
  candidate: HTMLElement,
  style: CSSStyleDeclaration,
): boolean {
  return (
    candidate.matches(TABBABLE_SELECTOR) &&
    candidate.tabIndex >= 0 &&
    !candidate.matches(":disabled") &&
    !hasDisabledDelegatingHost(candidate) &&
    !isInsideClosedDetails(candidate) &&
    style.visibility !== "hidden"
  );
}

function findFirstTabbableInSubtree(
  node: Node,
  excludedSet: ReadonlySet<Node>,
  anchorElement: HTMLElement,
): HTMLElement | null {
  if (excludedSet.has(node)) return null;
  if (node instanceof HTMLElement) {
    if (node.hidden || node.hasAttribute("inert")) return null;
    if (node.getAttribute("aria-hidden") === "true" && !composedContains(node, anchorElement)) return null;
    const style = getComputedStyle(node);
    if (style.display === "none") return null;
    if (node !== anchorElement && isFocusableInSubtree(node, style)) {
      return node;
    }
    if (node.shadowRoot) {
      if (node.shadowRoot.delegatesFocus && (node.getAttribute("tabindex") === "-1" || node.hasAttribute("disabled"))) {
        return null;
      }
      return findFirstTabbableInSubtree(node.shadowRoot, excludedSet, anchorElement);
    }
  }
  if (node instanceof HTMLSlotElement) {
    const assigned = node.assignedNodes({ flatten: true });
    if (assigned.length > 0) {
      for (const n of assigned) {
        const hit = findFirstTabbableInSubtree(n, excludedSet, anchorElement);
        if (hit) return hit;
      }
      return null;
    }
  }
  for (let child = node.firstChild; child; child = child.nextSibling) {
    const hit = findFirstTabbableInSubtree(child, excludedSet, anchorElement);
    if (hit) return hit;
  }
  return null;
}

function findNextTabbableAfter(
  anchorElement: HTMLElement,
  excludeRoots: HTMLElement | null | ReadonlyArray<HTMLElement | null>,
): HTMLElement | null {
  if (!anchorElement.isConnected) return null;
  const excludedList = Array.isArray(excludeRoots) ? excludeRoots : [excludeRoots];
  const excludedSet = new Set<Node>();
  for (const r of excludedList) {
    if (r) excludedSet.add(r);
  }
  const doc = anchorElement.ownerDocument;
  const topRoot: Node = doc?.body ?? doc?.documentElement ?? anchorElement.getRootNode();

  // Validate anchorElement sits inside topRoot's flat tree without passing an excluded/hidden/inert ancestor.
  let reachesTop = anchorElement === topRoot;
  let probe: Node | null = anchorElement;
  while (probe && !reachesTop) {
    if (excludedSet.has(probe)) return null;
    if (probe instanceof HTMLElement) {
      if (probe.hidden || probe.hasAttribute("inert") || getComputedStyle(probe).display === "none") return null;
    }
    const parent = parentInFlatTree(probe);
    if (!parent) break;
    // Unslotted light-DOM child of a shadow host is not in the flat tree.
    if (
      parent instanceof HTMLElement &&
      parent.shadowRoot &&
      probe.parentNode === parent &&
      !(probe instanceof Element && probe.assignedSlot) &&
      !(probe instanceof Text && probe.assignedSlot)
    ) {
      return null;
    }
    if (parent === topRoot) {
      reachesTop = true;
      break;
    }
    probe = parent;
  }
  if (!reachesTop) return null;

  // Ascend from anchorElement toward topRoot, scanning only following flat-tree siblings at each level.
  let current: Node = anchorElement;
  while (current !== topRoot) {
    // If current is assigned to a <slot>, scan remaining assigned nodes in that slot before ascending to the <slot>.
    const slot =
      current instanceof Element || current instanceof Text ? current.assignedSlot : null;
    if (slot) {
      const assigned = slot.assignedNodes({ flatten: true });
      const idx = assigned.indexOf(current);
      if (idx !== -1) {
        for (let i = idx + 1; i < assigned.length; i++) {
          const hit = findFirstTabbableInSubtree(assigned[i]!, excludedSet, anchorElement);
          if (hit) return hit;
        }
      }
      current = slot;
      continue;
    }

    // Scan following DOM siblings under the same parent.
    for (let sib = current.nextSibling; sib; sib = sib.nextSibling) {
      const hit = findFirstTabbableInSubtree(sib, excludedSet, anchorElement);
      if (hit) return hit;
    }

    const parent: Node | null = current.parentNode;
    if (!parent) break;
    if (parent instanceof ShadowRoot) {
      // Ascending out of a shadow root moves to its host (whose own light DOM was replaced by shadowRoot).
      current = parent.host;
      continue;
    }
    current = parent;
  }
  return null;
}

const menuSurfaceBg = (
  bg: string,
  fg = "var(--lustrous-color-on-surface)",
  muted = "var(--lustrous-color-on-surface-variant)",
) => `background-color: ${bg}; color: ${fg}; --lustrous-text-muted: ${muted};`;

const menuContainerBg = (name: string) =>
  menuSurfaceBg(
    `var(--lustrous-color-${name}-container)`,
    `var(--lustrous-color-on-${name}-container)`,
    `var(--lustrous-color-on-${name}-container)`,
  );

const MENU_ITEM_BG_DECLARATIONS: Record<Exclude<LustrousBackground, "none">, string> = {
  code: menuSurfaceBg(
    "var(--lustrous-color-code-background)",
    "var(--lustrous-color-code-primary-text)",
    "var(--lustrous-color-code-grey-text)",
  ),
  surface: menuSurfaceBg("var(--lustrous-color-surface)"),
  "surface-accent": menuSurfaceBg("var(--lustrous-color-surface-accent)"),
  "surface-bright": menuSurfaceBg("var(--lustrous-color-surface-bright)"),
  "surface-dim": menuSurfaceBg("var(--lustrous-color-surface-dim)"),
  "surface-inverted": menuSurfaceBg(
    "var(--lustrous-color-on-surface)",
    "var(--lustrous-color-surface)",
    "color-mix(in srgb, var(--lustrous-color-surface) 74%, var(--lustrous-color-on-surface))",
  ),
  "surface-container": menuSurfaceBg("var(--lustrous-color-surface-container)"),
  "surface-container-low": menuSurfaceBg("var(--lustrous-color-surface-container-low)"),
  "surface-container-high": menuSurfaceBg("var(--lustrous-color-surface-container-high)"),
  "surface-container-highest": menuSurfaceBg("var(--lustrous-color-surface-container-highest)"),
  "primary-container": menuContainerBg("primary"),
  "accent-container": menuSurfaceBg(
    "var(--lustrous-color-accent-container)",
    "var(--lustrous-color-on-accent-container)",
  ),
  "tertiary-container": menuContainerBg("tertiary"),
  "positive-container": menuContainerBg("positive"),
  "warning-container": menuContainerBg("warning"),
  "error-container": menuContainerBg("error"),
  "on-surface-low": menuSurfaceBg("var(--lustrous-color-on-surface-low)"),
  "user-bubble": menuSurfaceBg(
    "var(--lustrous-color-user-bubble)",
    "var(--lustrous-color-on-surface)",
    "color-mix(in srgb, var(--lustrous-color-on-surface) 72%, transparent)",
  ),
};

/**
 * `<lustrous-menu>` — Top-layer dropdown, context, and overflow menu with nested submenus.
 *
 * Supports `action`, `link`, `selection` (`single` | `multi`), `toggle` (`switch` | `checkbox`),
 * `submenu`, `header`, `section`, and `divider` items, compact and responsive density modes
 * (including shadow-crossing `data-menu-density` inheritance), frosted glass platter surfaces
 * (`surface="glass"` and shadow-crossing `data-menu-surface` inheritance), cancelable `lustrous-open-change`,
 * detached menus with `initial-focus-target` and forward-`Tab` traversal, `.companionElement`
 * toolbar pairing, full WAI-ARIA menu keyboard navigation (arrows, Home/End, typeahead, RTL-aware
 * submenu arrows, Escape), `item.tooltip` and automatic label truncation tooltips via
 * `<lustrous-tooltip>`, and keyboard-only focus restoration.
 *
 * @slot trigger - The menu trigger element (`aria-haspopup="menu"`, `aria-expanded`).
 * @fires lustrous-select - `CustomEvent<{ item, id?, value? }>` when an item is activated.
 * @fires lustrous-open-change - Cancelable `CustomEvent<{ open, reason, sourceEvent? }>` dispatched before `open` changes; call `preventDefault()` to veto.
 * @fires lustrous-submenu-open-change - `CustomEvent<{ id?: string; label: string; open: boolean }>` fired on interactive submenu open/close transitions.
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` after the menu opens or closes.
 * @csspart menu - Each `role="menu"` popup panel.
 * @csspart item - Each interactive menu row.
 */
@customElement("lustrous-menu")
export class LustrousMenu extends LustrousElement {
  static override styles = [
    lustrousBase,
    toCss(floatingResetCss),
    css`
      :host {
        display: inline-block;
      }
      .menu {
        box-sizing: border-box;
        width: 240px;
        max-height: min(
          var(--_lustrous-available-height, var(--_lustrous-menu-max-height, 320px)),
          var(--_lustrous-menu-max-height, 320px)
        );
        overflow-y: auto;
        padding: var(--lustrous-space-s);
        border: 1px solid var(--lustrous-color-outline-variant);
        border-radius: var(--lustrous-radius-l);
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        box-shadow: var(--lustrous-elevation-level2);
        z-index: var(--lustrous-z-dropdown);
        scrollbar-width: thin;
        scrollbar-color: var(--lustrous-color-on-surface-low) transparent;
      }
      .menu:not(:popover-open) {
        display: none;
      }
      .menu:focus:not(:focus-visible) {
        outline: none;
      }
      :host([max-height="available"]) .menu {
        max-height: var(--_lustrous-available-height, calc(100dvh - 32px));
      }
      :host([width]:not([width="max-content"])) .menu[data-path="root"] {
        width: var(--_lustrous-menu-width, 240px);
        max-width: var(--_lustrous-available-width, calc(100vw - 32px));
      }
      :host([width="max-content"]) .menu[data-path="root"] {
        width: max-content;
        min-width: min(var(--_lustrous-menu-min-width, 240px), var(--_lustrous-available-width, calc(100vw - 32px)));
        max-width: var(--_lustrous-available-width, calc(100vw - 32px));
      }
      .menu::-webkit-scrollbar {
        width: 12px;
      }
      .menu::-webkit-scrollbar-button {
        display: none;
        width: 0;
        height: 0;
      }
      .menu::-webkit-scrollbar-thumb {
        border: 4px solid transparent;
        border-radius: var(--lustrous-radius-full);
        background-clip: padding-box;
        background-color: var(--lustrous-color-on-surface-low);
      }
      .menu::-webkit-scrollbar-track {
        margin-block: var(--lustrous-space-s);
        background-color: transparent;
      }
      .item {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-s);
        width: 100%;
        min-height: 36px;
        padding: var(--lustrous-space-s);
        border-radius: var(--lustrous-radius-m);
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        user-select: none;
        ${lustrousType("body-small")}
      }
      .item::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        background-color: var(--lustrous-color-state-hover);
        opacity: 0;
        pointer-events: none;
        transition: opacity 150ms ease-in-out;
      }
      .item:hover::after,
      .item:focus-visible::after,
      .item.sub-open::after {
        opacity: 1;
      }
      .item:active::after {
        background-color: var(--lustrous-color-state-pressed);
      }
      .item:focus-visible {
        outline: 2px solid currentColor;
        outline-offset: -2px;
      }
      .item.selected:not([data-bg]),
      .item.sub-open:not([data-bg]) {
        background-color: var(--lustrous-color-surface-dim);
      }
      .item.selected:not([data-bg]) {
        ${lustrousSelectionIndicator}
      }
      .mobile-sub-header .label {
        ${lustrousType("body-small-emphasized")}
      }
      .item.destructive {
        color: var(--lustrous-color-error);
      }
      .item[aria-disabled="true"] {
        opacity: 0.38;
        cursor: default;
        pointer-events: auto;
      }
      .item[aria-disabled="true"]::after {
        opacity: 0;
      }
      .lead {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
      }
      .lead.nudge {
        width: 16px;
      }
      .trail {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        gap: var(--lustrous-space-xs);
      }
      .text {
        display: flex;
        flex-direction: column;
        flex-grow: 1;
        justify-content: center;
        min-width: 0;
        min-height: 20px;
      }
      .label-row {
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-s);
        min-width: 0;
      }
      .label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      lustrous-badge {
        flex-shrink: 0;
      }
      lustrous-badge.accent::part(badge) {
        background: var(--lustrous-color-accent-container);
        color: var(--lustrous-color-on-surface);
      }
      .hover-trail {
        display: none;
        color: var(--lustrous-color-on-surface-variant);
      }
      .item:hover .hover-trail,
      .item:focus-visible .hover-trail,
      .item:focus .hover-trail {
        display: inline-flex;
      }
      /* Mobile (<=768px): 44px touch targets, 24px leading graphics, and body-large labels. */
      @media ${unsafeCSS(breakpoints.mobile)} {
        .item {
          min-height: 44px;
          padding-block: var(--lustrous-space-m);
        }
        .lead:not(.nudge),
        .lead:not(.nudge) svg {
          width: 24px;
          height: 24px;
        }
        .text {
          min-height: 24px;
        }
        .label {
          ${lustrousType("body-large")}
        }
        .mobile-sub-header .label {
          ${lustrousType("body-large-emphasized")}
        }
      }
      /* Compact density: placed after the mobile media query so compact overrides mobile 44px sizing. */
      .menu.compact .item {
        gap: var(--lustrous-menu-compact-content-gap);
        min-height: 32px;
        padding-block: var(--lustrous-space-xs);
        padding-inline: var(--lustrous-menu-compact-padding-inline);
        border-radius: var(--lustrous-radius-s);
      }
      .menu.compact .lead:not(.nudge),
      .menu.compact .lead:not(.nudge) svg {
        width: 20px;
        height: 20px;
      }
      .menu.compact .text {
        min-height: 20px;
      }
      .menu.compact .label-row {
        gap: var(--lustrous-menu-compact-content-gap);
      }
      .menu.compact .label {
        ${lustrousType("body-small")}
        font-size: var(--lustrous-menu-compact-label-size);
        line-height: var(--lustrous-menu-compact-label-line-height);
      }
      .menu.compact .mobile-sub-header .label {
        ${lustrousType("body-small-emphasized")}
        font-size: var(--lustrous-menu-compact-label-size);
        line-height: var(--lustrous-menu-compact-label-line-height);
      }
      .menu.compact lustrous-badge::part(badge) {
        padding-inline: var(--lustrous-menu-compact-badge-padding-inline);
      }
      /* Frosted glass platter surface: remapped on internal .menu panels (never :host) via non-cyclic platter tokens. */
      .menu.glass {
        --lustrous-color-on-surface: var(--lustrous-platter-on-surface);
        --lustrous-color-on-surface-control: var(--lustrous-platter-on-surface-control);
        --lustrous-color-on-surface-low: var(--lustrous-platter-on-surface-low);
        --lustrous-color-on-surface-variant: var(--lustrous-platter-on-surface-variant);
        --lustrous-color-outline-variant: var(--lustrous-platter-border-color);
        --lustrous-color-state-disabled: var(--lustrous-platter-state-disabled);
        --lustrous-color-state-focus: var(--lustrous-platter-state-focus);
        --lustrous-color-state-hover: var(--lustrous-platter-state-hover);
        --lustrous-color-state-pressed: var(--lustrous-platter-state-pressed);
        --lustrous-color-surface: var(--lustrous-platter-surface);
        --lustrous-color-surface-container: var(--lustrous-platter-surface-container);
        --lustrous-color-surface-container-high: var(--lustrous-platter-surface-container-high);
        --lustrous-color-surface-container-highest: var(--lustrous-platter-surface-container-highest);
        --lustrous-color-surface-container-low: var(--lustrous-platter-surface-container-low);
        --lustrous-color-surface-dim: var(--lustrous-platter-surface-dim);
        --lustrous-elevation-level1: var(--lustrous-platter-elevation-level1);
        --lustrous-elevation-level2: var(--lustrous-platter-elevation-level2);
        --lustrous-text-muted: var(--lustrous-platter-on-surface-variant);
        border: 1px solid var(--lustrous-platter-border-color);
        background-color: var(--lustrous-platter-background);
        box-shadow: var(--lustrous-platter-elevation-level2);
        backdrop-filter: var(--lustrous-platter-backdrop-filter);
      }
      .menu.glass .item.sub-open:not([data-bg]) {
        background-color: var(--lustrous-platter-submenu-open-bg);
      }
      .desc {
        color: var(--lustrous-color-on-surface-variant);
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 1;
        overflow: hidden;
        ${lustrousType("body-small")}
      }
      .desc.lines-2 {
        -webkit-line-clamp: 2;
      }
      .desc.lines-3 {
        -webkit-line-clamp: 3;
      }
      .desc.lines-none {
        display: block;
      }
      .shortcut {
        color: var(--lustrous-color-on-surface-variant);
        white-space: nowrap;
        ${lustrousType("body-small")}
      }
      .header {
        margin-top: var(--lustrous-space-xs);
        padding: var(--lustrous-space-xs) var(--lustrous-space-s);
        color: var(--lustrous-color-on-surface-variant);
        ${lustrousType("body-small-emphasized")}
      }
      .group:first-child .header,
      .header:first-child {
        margin-top: 0;
      }
      .divider {
        height: 1px;
        margin: var(--lustrous-space-s);
        background-color: var(--lustrous-color-outline-variant);
      }
      .sub {
        display: contents;
      }
      lustrous-switch {
        pointer-events: none;
      }
      @media (prefers-reduced-transparency: reduce) {
        .menu.glass {
          background-color: var(--lustrous-color-surface-bright);
          backdrop-filter: none;
        }
      }
      @media (forced-colors: active) {
        .menu {
          border: 1px solid CanvasText;
        }
        .menu.glass {
          border: 1px solid CanvasText;
          background-color: Canvas;
          backdrop-filter: none;
        }
        .item:focus-visible {
          outline-color: Highlight;
        }
        .menu .item[aria-disabled="true"],
        .menu .item.destructive[aria-disabled="true"] {
          opacity: 1;
          color: GrayText;
          --lustrous-text-muted: GrayText;
        }
        .item[aria-disabled="true"] .desc,
        .item[aria-disabled="true"] .shortcut {
          color: GrayText;
        }
        .hover-trail {
          color: inherit;
        }
        .divider {
          background-color: CanvasText;
        }
        .item.selected,
        .item.selected-bg {
          outline: 1px solid Highlight;
          outline-offset: -1px;
        }
      }
    `,
    toCss(
      Object.entries(MENU_ITEM_BG_DECLARATIONS)
        .map(([k, v]) => `.item[data-bg="${k}"] { ${v} }`)
        .join("\n"),
    ),
    toCss(expandInCss(".menu:popover-open")),
  ];

  /** Menu content (property only). */
  @property({ attribute: false }) items: LustrousMenuItem[] = [];
  @property({ type: Boolean, reflect: true }) open = false;
  /** Placement edge relative to `.anchor` or the trigger. @default "bottom" */
  @property({ reflect: true }) side: FloatingSide = "bottom";
  /** Cross-axis alignment. @default "start" */
  @property({ reflect: true }) align: FloatingAlign = "start";
  /** Gap from the trigger, px. @default 4 */
  @property({ type: Number }) offset = 4;
  /**
   * Additional offset along the alignment axis in pixels.
   * RTL-aware: with `align="end"`, negative values shift the popup outward past the inline-end edge. @default 0
   */
  @property({ type: Number, reflect: true, attribute: "align-offset" }) alignOffset = 0;
  /**
   * Controls how the menu popup avoids viewport edge collisions.
   * Accepts `"flip"`, `"none"`, or a `FloatingCollisionAvoidance` object (property only). @default "flip"
   */
  @property({
    attribute: "collision-avoidance",
    converter: {
      fromAttribute: (v: string | null): LustrousMenuCollisionAvoidance => (v === "none" ? "none" : "flip"),
    },
  })
  collisionAvoidance?: LustrousMenuCollisionAvoidance = "flip";
  /**
   * Row density for this menu and nested submenus (`"responsive"` | `"compact"`).
   * When unset, inherits the nearest ancestor's `data-menu-density` attribute, defaulting to `"responsive"`.
   */
  @property({ reflect: true }) density?: LustrousMenuDensity;

  /**
   * Visual surface material for this menu and nested submenus (`"default"` | `"glass"`).
   * When unset, inherits the nearest ancestor's `data-menu-surface` attribute, defaulting to `"default"`.
   */
  @property({ reflect: true }) surface?: LustrousMenuSurface;

  @property({
    reflect: true,
    attribute: "max-height",
    converter: {
      fromAttribute: (v: string | null) =>
        v === null || v === "" ? undefined : v === "available" ? "available" : Number(v),
      toAttribute: (v: number | "available" | undefined) =>
        v === undefined || v === null ? null : String(v),
    },
  })
  maxHeight?: number | "available";

  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) =>
        v === null || v === "" ? undefined : v === "max-content" ? "max-content" : Number(v),
      toAttribute: (v: number | "max-content" | undefined) =>
        v === undefined || v === null ? null : String(v),
    },
  })
  width?: number | "max-content";

  /** Minimum width in pixels when `width="max-content"` is used, bounded by available viewport width. @default 240 */
  @property({ type: Number, reflect: true, attribute: "min-width" }) minWidth?: number;

  /**
   * Element the popup is positioned against instead of the trigger.
   * Without a slotted `trigger`, renders a detached menu.
   */
  @property({ attribute: false }) anchor?: Element | null;
  /**
   * Element focused instead of the trigger when the menu closes via item selection or `hide()`.
   * Also honored on Escape when `return-focus-on-escape` is set. On detached menus (`anchor`
   * without a slotted `trigger`), also honored on non-item, non-Tab closes (pass `false` to skip
   * returning focus to the anchor).
   */
  @property({ attribute: false }) returnFocus?: HTMLElement | boolean | null;
  /**
   * Also focus `returnFocus` when the menu closes on Escape.
   * Outside clicks keep default focus behavior. @default false
   */
  @property({ type: Boolean, reflect: true, attribute: "return-focus-on-escape" }) returnFocusOnEscape = false;
  /**
   * Optional companion floating container (such as a reaction toolbar paired with the menu) that
   * stays open on focus/pointer interaction and participates in trap-free `Tab` / `Shift+Tab`
   * traversal after menu items.
   */
  @property({ attribute: false }) companionElement: HTMLElement | null = null;
  /**
   * Initial focus target when opening a detached menu (`anchor` without a slotted `trigger`).
   * Triggered menus always focus the first (or last, on `ArrowUp`) item on open. @default "popup"
   */
  @property({ reflect: true, attribute: "initial-focus-target" }) initialFocusTarget: "first" | "last" | "popup" = "popup";
  /** Accessible name of the menu panel. Defaults to the trigger's text or `aria-label`. */
  @property() label = "";
  /** Also open when the pointer rests on the trigger. */
  @property({ type: Boolean, reflect: true, attribute: "open-on-hover" }) openOnHover = false;
  /** Hover delay before opening, ms (with `open-on-hover`). @default 100 */
  @property({ type: Number, attribute: "hover-open-delay" }) hoverOpenDelay = 100;
  /** Delay before a hover-opened menu closes after the pointer leaves, ms. @default 0 */
  @property({ type: Number, attribute: "hover-close-delay" }) hoverCloseDelay = 0;

  private openedByHover = false;
  /** Absorbs the first pointer click on a hover-opened menu while preserving hover-dismiss on leave. */
  private hoverAbsorbClick = false;
  private hoverAbsorbClickOnDismiss = false;
  private hoverDismissedAt = Number.NEGATIVE_INFINITY;
  private itemTipCloseTimer?: ReturnType<typeof setTimeout>;
  private pointerOverItemTip = false;
  private readonly hoverIntent = new HoverIntentController(this, {
    openDelay: () => this.hoverOpenDelay,
    closeDelay: () => this.hoverCloseDelay,
    canOpen: () =>
      this.openOnHover && !this.open && !(this.trigger as HTMLElement & { disabled?: boolean })?.disabled,
    canClose: () => this.open && this.openedByHover,
    isFocusInside: () => this.isFocusInsideMenu(),
    onOpen: (e) => {
      this.openedByHover = true;
      this.hoverAbsorbClick = true;
      if (!this.requestOpenChange(true, "trigger-hover", e)) {
        this.openedByHover = false;
        this.hoverAbsorbClick = false;
      }
    },
    onClose: (e) => {
      this.requestOpenChange(false, "trigger-hover", e);
    },
  });

  @query(".menu[data-path='root']") private root!: HTMLDivElement;
  @query("lustrous-tooltip.item-tip") private itemTip?: LustrousTooltip;
  private readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);
  @state() private inheritedDensity: LustrousMenuDensity = "responsive";
  @state() private inheritedSurface: LustrousMenuSurface = "default";
  @state() private openSubs = new Set<string>();
  /** Mobile (`<=768px`) in-place submenu drill-down path (`null` = not yet interacted, uses `defaultOpen` path). */
  @state() private mobileSubPath: string[] | null = null;
  private itemTipOpen = false;
  private itemTipContent = "";
  private itemTipSide: LustrousTooltipSide = "inline-end";
  private itemTipAnchor: Element | null = null;
  private enabledItemsCache = new WeakMap<Element, HTMLElement[]>();
  private activeRovingItem = new WeakMap<Element, HTMLElement>();
  private labelOverflowCache = new WeakMap<HTMLElement, boolean>();
  private lastNavCacheMobile?: boolean;
  private readonly mobileViewport = new LustrousMediaController(this, "mobile");
  private readonly shortcutScope = new LustrousShortcutScopeController(this, { active: false });
  private readonly documentListeners = new DocumentListenersController(this, {
    active: false,
    listeners: [{ type: "keydown", listener: (e) => this.onDocumentKeydown(e) }],
  });
  private keyboardModality = false;
  private closedByItem = false;
  private closedByHide = false;
  private closedByForwardTab = false;
  private closedByEscape = false;
  private closedByOutsidePress = false;
  private closedByFocusOut = false;
  private activatingItem = false;
  private suppressOutsideFocusOut = false;
  private suppressOutsideFocusOutTimer?: ReturnType<typeof setTimeout>;
  private ignoredSiblingMenu?: LustrousMenu;
  private ignoredSiblingSync = false;
  private ignoredSiblingRaf?: number;
  private ignoredSiblingTimer?: ReturnType<typeof setTimeout>;
  private openListenersActive = false;
  private companionKeydownActive = false;
  private wasMobileOpen = false;
  private initialFocusRaf?: number;
  private mobileSubGen = 0;
  private trigger?: HTMLElement;
  private cleanups = new Map<string, () => void>();
  private scopeObserver?: MutationObserver;
  private dismissedAt = Number.NEGATIVE_INFINITY;
  private focusLastOnOpen = false;
  private suppressHoverUntil = Number.NEGATIVE_INFINITY;

  private get hasTrigger(): boolean {
    return Boolean(this.trigger);
  }

  private get isDetached(): boolean {
    return !this.hasTrigger && Boolean(this.anchor);
  }

  private get effectiveCompact(): boolean {
    return (this.density ?? this.inheritedDensity) === "compact";
  }

  private get effectiveGlass(): boolean {
    return (this.surface ?? this.inheritedSurface) === "glass";
  }

  private syncInheritedContext(): void {
    if (isServer || !this.isConnected) return;
    this.inheritedDensity = findAncestorAttr(this, "data-menu-density", ["compact", "responsive"]) ?? "responsive";
    this.inheritedSurface = findAncestorAttr(this, "data-menu-surface", ["glass", "default"]) ?? "default";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!isServer) {
      if (this.hasUpdated) this.syncTriggerFromSlot();
      if (!this.arrivedWithShadowRoot) this.syncInheritedContext();
      if (this.open && this.root?.matches(":popover-open")) {
        this.startOpenListeners();
        this.startScopeObserver();
      }
    }
    this.documentListeners.setActive(this.open);
    this.shortcutScope.setActive(this.open);
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    if (!isServer && this.arrivedWithShadowRoot) {
      this.syncInheritedContext();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (!isServer) {
      this.stopOpenListeners();
      this.syncCompanionKeydownListener(false);
    }
    this.cancelInitialFocusFrame();
    this.mobileSubGen++;
    clearTimeout(this.itemTipCloseTimer);
    this.hideItemTooltip();
    this.stopScopeObserver();
    this.bindTrigger(undefined);
    for (const c of this.cleanups.values()) c();
    this.cleanups.clear();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (
      !isServer &&
      this.isConnected &&
      (this.hasUpdated || !this.arrivedWithShadowRoot) &&
      (!this.hasUpdated || (changed.has("open") && this.open) || changed.has("density") || changed.has("surface"))
    ) {
      this.syncInheritedContext();
    }
    const isMobileOpen = this.mobileViewport.matches && this.open;
    if (this.wasMobileOpen && !isMobileOpen && this.mobileSubPath !== null) {
      this.mobileSubPath = null;
    }
    this.wasMobileOpen = isMobileOpen;
    if (changed.has("open")) {
      this.documentListeners.setActive(this.open);
      this.shortcutScope.setActive(this.open);
      this.mobileSubPath = null;
      if (this.open) {
        this.closedByItem = false;
        this.closedByHide = false;
        this.closedByForwardTab = false;
        this.closedByEscape = false;
        this.closedByOutsidePress = false;
        this.closedByFocusOut = false;
      }
    }
    if (changed.has("maxHeight")) {
      setHostVar(
        this,
        "--_lustrous-menu-max-height",
        typeof this.maxHeight === "number" && Number.isFinite(this.maxHeight) ? `${this.maxHeight}px` : undefined,
      );
    }
    if (changed.has("width")) {
      setHostVar(
        this,
        "--_lustrous-menu-width",
        typeof this.width === "number" && Number.isFinite(this.width) ? `${this.width}px` : undefined,
      );
    }
    if (changed.has("minWidth")) {
      setHostVar(
        this,
        "--_lustrous-menu-min-width",
        typeof this.minWidth === "number" && Number.isFinite(this.minWidth) && this.minWidth >= 0
          ? `${this.minWidth}px`
          : undefined,
      );
    }
  }

  /** Dispatches cancelable `lustrous-open-change` before mutating `open`; returns `false` if vetoed. */
  private requestOpenChange(
    nextOpen: boolean,
    reason: LustrousMenuOpenChangeReason,
    sourceEvent?: Event,
    afterClose?: () => void,
  ): boolean {
    if (nextOpen === this.open) return true;
    const event: LustrousMenuOpenChangeEvent = new CustomEvent("lustrous-open-change", {
      detail: { open: nextOpen, reason, ...(sourceEvent ? { sourceEvent } : {}) },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (!this.dispatchEvent(event)) return false;
    const mobileOpenSubs = !nextOpen && this.mobileViewport.matches ? this.resolveMobileState().resolvedSubmenus : [];
    this.open = nextOpen;
    if (!nextOpen) {
      this.mobileSubPath = null;
      try {
        afterClose?.();
      } finally {
        this.notifySubmenusOnRootClose(mobileOpenSubs);
      }
    }
    return true;
  }

  private getDeepActiveElement(): HTMLElement | null {
    let active: Element | null = typeof document !== "undefined" ? document.activeElement : null;
    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement;
    }
    return active instanceof HTMLElement ? active : null;
  }

  private isInsideMenuTree(node: Node | null): boolean {
    if (!node) return false;
    if (this.root && composedContains(this.root, node)) return true;
    for (const path of this.openSubs) {
      const panel = this.subPanel(path);
      if (panel && composedContains(panel, node)) return true;
    }
    return false;
  }

  private isFocusInsideMenu(): boolean {
    const active = this.getDeepActiveElement();
    return active !== null && (this.isInsideMenuTree(active) || this.isInsideCompanion(active));
  }

  private isInsideCompanion(node: Node | null, event?: Event): boolean {
    const companion = this.companionElement;
    if (!companion) return false;
    if (node && isNodeInSubtree(companion, node)) return true;
    if (event && typeof event.composedPath === "function") {
      return event.composedPath().some((target) => target instanceof Node && isNodeInSubtree(companion, target));
    }
    return false;
  }

  private syncCompanionKeydownListener(force?: boolean): void {
    if (typeof document === "undefined") return;
    const shouldListen = force ?? (!isServer && this.isConnected && this.open && Boolean(this.companionElement));
    if (shouldListen && !this.companionKeydownActive) {
      document.addEventListener("keydown", this.onCompanionDocumentKeydown);
      this.companionKeydownActive = true;
    } else if (!shouldListen && this.companionKeydownActive) {
      document.removeEventListener("keydown", this.onCompanionDocumentKeydown);
      this.companionKeydownActive = false;
    }
  }

  private startOpenListeners(): void {
    if (this.openListenersActive || typeof document === "undefined") return;
    this.openListenersActive = true;
    document.addEventListener("pointerdown", this.onDocumentPointerDown, { capture: true, passive: true });
    document.addEventListener(LUSTROUS_MENU_OPENED_EVENT, this.onSiblingMenuOpened);
    this.syncCompanionKeydownListener();
  }

  private stopOpenListeners(): void {
    if (this.openListenersActive && typeof document !== "undefined") {
      document.removeEventListener("pointerdown", this.onDocumentPointerDown, { capture: true });
      document.removeEventListener(LUSTROUS_MENU_OPENED_EVENT, this.onSiblingMenuOpened);
    }
    this.openListenersActive = false;
    this.syncCompanionKeydownListener(false);
    this.suppressOutsideFocusOut = false;
    clearTimeout(this.suppressOutsideFocusOutTimer);
    this.clearIgnoredSibling();
  }

  private clearIgnoredSibling(): void {
    this.ignoredSiblingMenu = undefined;
    this.ignoredSiblingSync = false;
    if (this.ignoredSiblingRaf !== undefined) {
      cancelAnimationFrame(this.ignoredSiblingRaf);
      this.ignoredSiblingRaf = undefined;
    }
    clearTimeout(this.ignoredSiblingTimer);
    this.ignoredSiblingTimer = undefined;
  }

  private ignoreSiblingFocusOut(source: LustrousMenu): void {
    this.clearIgnoredSibling();
    this.ignoredSiblingMenu = source;
    this.ignoredSiblingSync = true;
    queueMicrotask(() => {
      if (this.ignoredSiblingMenu === source) this.ignoredSiblingSync = false;
    });
    const scheduleClear = () => {
      this.ignoredSiblingTimer = setTimeout(() => {
        if (this.ignoredSiblingMenu === source) {
          this.ignoredSiblingMenu = undefined;
          this.ignoredSiblingSync = false;
        }
        this.ignoredSiblingTimer = undefined;
      }, 0);
    };
    if (typeof requestAnimationFrame === "function") {
      // Clear after the opening sibling's deferred rAF initial-focus retry settles.
      this.ignoredSiblingRaf = requestAnimationFrame(() => {
        this.ignoredSiblingRaf = undefined;
        scheduleClear();
      });
    } else {
      scheduleClear();
    }
  }

  private cancelInitialFocusFrame(): void {
    if (this.initialFocusRaf !== undefined) {
      cancelAnimationFrame(this.initialFocusRaf);
      this.initialFocusRaf = undefined;
    }
  }

  private positionRoot(): void {
    const root = this.root;
    if (!root) return;
    this.cleanups.get("root")?.();
    this.cleanups.set(
      "root",
      autoPosition(this.anchor ?? this.trigger ?? this, root, () => {
        const rawAlignOffset = Number.isFinite(this.alignOffset) ? this.alignOffset : 0;
        return {
          side: this.side,
          align: this.align,
          offset: this.offset,
          alignOffset: this.align === "end" ? -rawAlignOffset : rawAlignOffset,
          collisionAvoidance: this.collisionAvoidance,
        };
      }),
    );
  }

  private onDocumentPointerDown = (e: PointerEvent): void => {
    if (!this.open) return;
    const path = e.composedPath();
    if (this.root && path.includes(this.root)) return;
    for (const subPath of this.openSubs) {
      const panel = this.subPanel(subPath);
      if (panel && path.includes(panel)) return;
    }
    if (this.trigger && path.includes(this.trigger)) return;
    if (this.isInsideCompanion(e.target instanceof Node ? e.target : null, e)) return;
    this.closedByOutsidePress = true;
    if (!this.requestOpenChange(false, "outside-press", e)) {
      this.closedByOutsidePress = false;
      // Suppress the synchronous blur produced by this vetoed pointer press so it does not close via focus-out.
      this.suppressOutsideFocusOut = true;
      clearTimeout(this.suppressOutsideFocusOutTimer);
      this.suppressOutsideFocusOutTimer = setTimeout(() => {
        this.suppressOutsideFocusOut = false;
      }, 0);
    }
  };

  private onSiblingMenuOpened = (e: Event): void => {
    if (!this.open) return;
    const source = (e as CustomEvent<{ source?: LustrousMenu }>).detail?.source;
    if (!source || source === this) return;
    // Detached menus (anchor without a slotted trigger) ignore sibling-open closes, including the sibling's initial focus transfer.
    if (!this.hasTrigger || this.isDetached) {
      this.ignoreSiblingFocusOut(source);
      return;
    }
    if (!this.requestOpenChange(false, "sibling-open", e)) {
      this.ignoreSiblingFocusOut(source);
    }
  };

  private onMenuFocusOut = (e: FocusEvent): void => {
    if (!this.open || this.activatingItem || this.closedByForwardTab || this.suppressOutsideFocusOut) return;
    const nextFocus = e.relatedTarget as Node | null;
    if (!nextFocus) return;
    if (this.isInsideMenuTree(nextFocus)) return;
    if (this.isInsideCompanion(nextFocus, e)) return;
    if (this.hasTrigger && this.trigger && composedContains(this.trigger, nextFocus)) return;
    if (this.ignoredSiblingMenu) {
      const sibling = this.ignoredSiblingMenu;
      const active = this.getDeepActiveElement();
      const targetsSibling =
        isNodeInSubtree(sibling, nextFocus) ||
        (active !== null && isNodeInSubtree(sibling, active)) ||
        (this.ignoredSiblingSync &&
          nextFocus instanceof HTMLElement &&
          nextFocus.shadowRoot !== null &&
          isNodeInSubtree(nextFocus.shadowRoot, sibling));
      if (targetsSibling) return;
    }
    this.closedByFocusOut = true;
    if (!this.requestOpenChange(false, "focus-out", e)) {
      this.closedByFocusOut = false;
    }
  };

  /** Closes the menu if its trigger scope or an ancestor is hidden. */
  private isScopeHidden(): boolean {
    if (!this.isConnected) return true;
    return isHiddenInFlatTree(this.anchor ?? this.trigger ?? this);
  }

  private scopeCheckRaf = 0;
  private scopeMaxMutatedIdx = -1;
  private scopeChain: Node[] = [];

  /** Observes only ancestor elements (no `subtree: true`) for visibility attributes and direct parent `childList` removals. */
  private startScopeObserver(): void {
    this.stopScopeObserver();
    if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
    const scope = this.anchor ?? this.trigger ?? this;
    const chain: Node[] = [];
    const chainSet = new Set<Node>();
    const chainIndex = new Map<Node, number>();
    const targets = new Map<Node, { attributes: boolean; childList: boolean }>();
    const mark = (node: Node, kind: "attributes" | "childList") => {
      const entry = targets.get(node) ?? { attributes: false, childList: false };
      entry[kind] = true;
      targets.set(node, entry);
    };
    for (let n: Node | null = scope; n && n !== document; n = parentInFlatTree(n)) {
      chainIndex.set(n, chain.length);
      chain.push(n);
      chainSet.add(n);
      if (n instanceof HTMLElement) mark(n, "attributes");
      if (n.parentNode) mark(n.parentNode, "childList");
    }
    this.scopeChain = chain;

    const flushStyleCheck = () => {
      this.scopeCheckRaf = 0;
      const maxIdx = this.scopeMaxMutatedIdx;
      this.scopeMaxMutatedIdx = -1;
      if (!this.open) return;
      if (!this.isConnected || !scope.isConnected) {
        this.requestOpenChange(false, "anchor-hidden");
        return;
      }
      const limit = Math.min(maxIdx, this.scopeChain.length - 1);
      for (let i = 0; i <= limit; i += 1) {
        const node = this.scopeChain[i];
        if (node instanceof HTMLElement && (node.hidden || getComputedStyle(node).display === "none")) {
          this.requestOpenChange(false, "anchor-hidden");
          return;
        }
      }
    };

    const scheduleStyleCheck = (idx: number) => {
      if (idx > this.scopeMaxMutatedIdx) this.scopeMaxMutatedIdx = idx;
      if (typeof requestAnimationFrame !== "function") {
        flushStyleCheck();
        return;
      }
      if (!this.scopeCheckRaf) {
        this.scopeCheckRaf = requestAnimationFrame(flushStyleCheck);
      }
    };

    const check = (records: MutationRecord[]) => {
      if (!this.open) return;
      if (!this.isConnected || !scope.isConnected) {
        this.requestOpenChange(false, "anchor-hidden");
        return;
      }
      let watchedRemoved = false;
      let highestAttrIdx = -1;

      for (const record of records) {
        if (record.type === "childList") {
          for (const removed of record.removedNodes) {
            if (chainSet.has(removed)) {
              watchedRemoved = true;
              break;
            }
          }
          if (watchedRemoved) break;
        } else if (record.type === "attributes" && record.target instanceof HTMLElement) {
          const target = record.target;
          if (target.hidden || (record.attributeName === "style" && target.style.display === "none")) {
            this.requestOpenChange(false, "anchor-hidden");
            return;
          }
          const idx = chainIndex.get(target);
          if (idx !== undefined && idx > highestAttrIdx) {
            highestAttrIdx = idx;
          }
        }
      }

      if (watchedRemoved) {
        if (this.isScopeHidden()) {
          this.requestOpenChange(false, "anchor-hidden");
        } else if (this.open && this.isConnected) {
          this.startScopeObserver();
        }
        return;
      }

      if (highestAttrIdx >= 0) {
        scheduleStyleCheck(highestAttrIdx);
      }
    };

    this.scopeObserver = new MutationObserver(check);
    for (const [node, flags] of targets) {
      this.scopeObserver.observe(node, {
        ...(flags.attributes ? { attributes: true, attributeFilter: HIDDEN_SCOPE_ATTRS } : {}),
        ...(flags.childList ? { childList: true } : {}),
      });
    }
  }

  private stopScopeObserver(): void {
    if (this.scopeCheckRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this.scopeCheckRaf);
    }
    this.scopeCheckRaf = 0;
    this.scopeMaxMutatedIdx = -1;
    this.scopeChain = [];
    this.scopeObserver?.disconnect();
    this.scopeObserver = undefined;
  }

  /** Opens the menu and focuses the initial target. */
  show(): void {
    this.requestOpenChange(true, "imperative");
  }

  /** Closes the menu (and any submenus). */
  hide(): void {
    const prev = this.closedByHide;
    this.closedByHide = true;
    if (!this.requestOpenChange(false, "imperative")) {
      this.closedByHide = prev;
    }
  }

  private validReturnFocusTarget(): HTMLElement | null {
    const target = getValidAnchorFocusTarget(this.returnFocus instanceof Element ? this.returnFocus : null);
    if (!target || (typeof document !== "undefined" && target === document.body)) return null;
    return target;
  }

  private resolveLiveSlot(event: Event, selector: string): HTMLSlotElement | null {
    const current = event.currentTarget as HTMLSlotElement | null;
    const live =
      current?.isConnected && current.getRootNode() === this.renderRoot
        ? current
        : this.renderRoot.querySelector<HTMLSlotElement>(selector);
    return live?.isConnected && live.getRootNode() === this.renderRoot ? live : null;
  }

  private bindTrigger(el: HTMLElement | undefined): void {
    if (el === this.trigger) return;
    this.trigger?.removeEventListener("click", this.onTriggerClick);
    this.trigger?.removeEventListener("keydown", this.onTriggerKeydown);
    this.trigger?.removeEventListener("pointerenter", this.onHoverEnter);
    this.trigger?.removeEventListener("pointerleave", this.onHoverLeave);
    this.trigger = el;
    el?.addEventListener("click", this.onTriggerClick);
    el?.addEventListener("keydown", this.onTriggerKeydown);
    el?.addEventListener("pointerenter", this.onHoverEnter);
    el?.addEventListener("pointerleave", this.onHoverLeave);
    this.syncTriggerAria();
  }

  private syncTriggerFromSlot(): void {
    if (isServer || !this.isConnected) return;
    const slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="trigger"]');
    if (!slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    this.bindTrigger(slot.assignedElements()[0] as HTMLElement | undefined);
  }

  private onTriggerSlotChange(e: Event): void {
    if (!this.isConnected) return;
    const slot = this.resolveLiveSlot(e, 'slot[name="trigger"]');
    if (!slot) return;
    this.bindTrigger(slot.assignedElements()[0] as HTMLElement | undefined);
  }

  private syncTriggerAria(): void {
    if (!this.trigger) return;
    this.trigger.setAttribute("aria-haspopup", "menu");
    this.trigger.setAttribute("aria-expanded", this.open ? "true" : "false");
  }

  private onTriggerClick = (e: MouseEvent): void => {
    if ((this.trigger as HTMLElement & { disabled?: boolean })?.disabled) return;
    const isKeyboardClick = e.detail === 0;
    this.keyboardModality = isKeyboardClick;
    this.hoverIntent.cancel();
    if (this.open && this.hoverAbsorbClick && !isKeyboardClick) {
      // First pointer click on a hover-opened menu keeps it open while preserving hover-dismiss on leave.
      this.hoverAbsorbClick = false;
      return;
    }
    if (
      !isKeyboardClick &&
      !this.open &&
      performance.now() - this.hoverDismissedAt < 300 &&
      this.hoverAbsorbClickOnDismiss
    ) {
      this.hoverDismissedAt = Number.NEGATIVE_INFINITY;
      this.hoverAbsorbClickOnDismiss = false;
      this.openedByHover = true;
      this.hoverAbsorbClick = false;
      if (!this.requestOpenChange(true, "trigger-press", e)) {
        this.openedByHover = false;
      }
      return;
    }
    if (!isKeyboardClick && !this.open && performance.now() - this.dismissedAt < 300) return;
    this.requestOpenChange(!this.open, "trigger-press", e);
  };

  private onHoverEnter = (e: PointerEvent): void => {
    this.hoverIntent.onTriggerEnter(e);
  };

  private onHoverLeave = (e: PointerEvent): void => {
    this.hoverIntent.onTriggerLeave(e);
  };

  /** Entering the menu (or a descendant submenu) cancels a pending hover close. */
  private onPanelEnter = (): void => {
    this.hoverIntent.onSurfaceEnter();
  };

  private onPanelLeave = (e: PointerEvent): void => {
    this.hoverIntent.onSurfaceLeave(e);
  };

  private onPanelFocusIn = (): void => {
    this.hoverIntent.notifyFocusIn();
  };

  private onTriggerKeydown = (e: KeyboardEvent): void => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      this.keyboardModality = true;
      const wantLast = e.key === "ArrowUp";
      if (this.open) {
        this.focusItem(this.root, wantLast ? "last" : "first");
      } else {
        this.focusLastOnOpen = wantLast;
        if (!this.requestOpenChange(true, "trigger-press", e)) {
          this.focusLastOnOpen = false;
        }
      }
    }
  };

  private onDocumentKeydown = (e: KeyboardEvent): void => {
    if (!this.open || e.key !== "Escape" || e.defaultPrevented) return;
    if (!this.shortcutScope.canHandleEscape(e)) return;
    e.preventDefault();
    if (this.openSubs.size > 0) {
      const deepest = [...this.openSubs].sort((a, b) => b.split("/").length - a.split("/").length || b.length - a.length)[0];
      if (deepest) {
        this.closeSub(deepest, false);
        return;
      }
    }
    const deepActive = this.getDeepActiveElement();
    const focusInCompanion = deepActive !== null && this.isInsideCompanion(deepActive);
    this.closeAll(focusInCompanion, false, "escape-key", e);
  };

  /** Bridges trap-free Tab / Shift+Tab traversal between the menu and its companion container. */
  private onCompanionDocumentKeydown = (e: KeyboardEvent): void => {
    const companion = this.companionElement;
    if (
      !this.open ||
      !companion ||
      e.defaultPrevented ||
      e.isComposing ||
      e.key !== "Tab" ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    ) {
      return;
    }
    const active = this.getDeepActiveElement();
    if (!active || !isNodeInSubtree(companion, active)) return;
    const tabbables = getTabbableElementsInside(companion);
    const currentIndex = tabbables.indexOf(active);
    if (e.shiftKey) {
      if (currentIndex > 0) {
        // Step explicitly through composed tabbables so WebKit reliably reverse-tabs into
        // Shadow DOM `delegatesFocus` controls.
        e.preventDefault();
        tabbables[currentIndex - 1]!.focus();
        return;
      }
      if (currentIndex <= 0 && this.focusActiveOrEdgeItem("first")) {
        e.preventDefault();
      }
      return;
    }
    if (currentIndex >= 0 && currentIndex < tabbables.length - 1) {
      e.preventDefault();
      tabbables[currentIndex + 1]!.focus();
      return;
    }
    const origin = this.trigger ?? getValidAnchorFocusTarget(this.anchor);
    if (origin) {
      e.preventDefault();
      this.closedByForwardTab = true;
      const advanceFocus = () => {
        const nextTabbable = findNextTabbableAfter(origin, [this.root, companion]);
        if (nextTabbable) {
          nextTabbable.focus();
        } else {
          origin.focus({ preventScroll: true });
        }
      };
      if (!this.requestOpenChange(false, "focus-out", e, advanceFocus)) {
        this.closedByForwardTab = false;
      }
      return;
    }
    this.closedByFocusOut = true;
    if (!this.requestOpenChange(false, "focus-out", e)) {
      e.preventDefault();
      this.closedByFocusOut = false;
    }
  };

  private invalidateNavigationCaches(): void {
    this.enabledItemsCache = new WeakMap();
    this.activeRovingItem = new WeakMap();
    this.labelOverflowCache = new WeakMap();
  }

  private syncItemTooltipDom(): void {
    const tip = this.itemTip;
    if (!tip) return;
    if (tip.content !== this.itemTipContent) tip.content = this.itemTipContent;
    if (tip.side !== this.itemTipSide) tip.side = this.itemTipSide;
    if (tip.anchor !== this.itemTipAnchor) tip.anchor = this.itemTipAnchor;
    if (tip.open !== this.itemTipOpen) tip.open = this.itemTipOpen;
  }

  private isLabelTruncated(el: HTMLElement): boolean {
    const cached = this.labelOverflowCache.get(el);
    if (cached !== undefined) return cached;
    const labelEl = el.querySelector<HTMLElement>(".label");
    const truncated = Boolean(
      labelEl && (labelEl.scrollWidth > labelEl.clientWidth || labelEl.scrollHeight > labelEl.clientHeight),
    );
    this.labelOverflowCache.set(el, truncated);
    return truncated;
  }

  private showItemTooltip(item: InteractiveItem, el: HTMLElement, fromFocus = false): void {
    clearTimeout(this.itemTipCloseTimer);
    this.itemTipCloseTimer = undefined;
    if (item.tooltip) {
      if (fromFocus && !this.keyboardModality) return;
      this.itemTipAnchor = el;
      this.itemTipContent = item.tooltip;
      this.itemTipSide = "inline-end";
      this.itemTipOpen = true;
      this.syncItemTooltipDom();
      return;
    }
    if (fromFocus || (this.mobileViewport.matches && !this.effectiveCompact)) return;
    if (this.isLabelTruncated(el)) {
      this.itemTipAnchor = el;
      this.itemTipContent = item.label;
      this.itemTipSide = "top";
      this.itemTipOpen = true;
      this.syncItemTooltipDom();
    } else {
      this.hideItemTooltip();
    }
  }

  private scheduleHideItemTooltip(): void {
    clearTimeout(this.itemTipCloseTimer);
    this.itemTipCloseTimer = setTimeout(() => {
      this.itemTipCloseTimer = undefined;
      if (this.pointerOverItemTip) return;
      const active = this.getDeepActiveElement();
      if (this.keyboardModality && this.itemTipAnchor && active === this.itemTipAnchor) return;
      this.hideItemTooltip();
    }, HOVER_BRIDGE_MS);
  }

  private hideItemTooltip(): void {
    clearTimeout(this.itemTipCloseTimer);
    this.itemTipCloseTimer = undefined;
    this.pointerOverItemTip = false;
    if (!this.itemTipOpen && !this.itemTipAnchor && !this.itemTip?.open) return;
    this.itemTipOpen = false;
    this.itemTipAnchor = null;
    if (this.itemTip) {
      this.itemTip.anchor = null;
      this.itemTip.open = false;
      this.itemTip.querySelector<HTMLElement>("[popover]")?.hidePopover?.();
    }
  }

  private enabledItems(menu: Element): HTMLElement[] {
    const cached = this.enabledItemsCache.get(menu);
    if (cached) return cached;
    const list = [...menu.querySelectorAll<HTMLElement>(".item")].filter(
      (el) =>
        el.closest(".menu") === menu &&
        (el.getAttribute("aria-disabled") !== "true" || el.hasAttribute("data-has-tooltip")),
    );
    this.enabledItemsCache.set(menu, list);
    return list;
  }

  private setRovingTabindex(menu: Element, active: HTMLElement): void {
    let prev = this.activeRovingItem.get(menu);
    if (!prev) {
      const candidate = menu.querySelector<HTMLElement>('.item[tabindex="0"]');
      if (candidate && this.menuOf(candidate) === menu) prev = candidate;
    }
    if (prev && prev !== active && this.menuOf(prev) === menu) {
      prev.tabIndex = -1;
    }
    if (active.tabIndex !== 0) active.tabIndex = 0;
    this.activeRovingItem.set(menu, active);
  }

  private focusItem(
    menu: Element,
    which: "first" | "last" | "next" | "prev",
    from?: Element,
    preventScroll = false,
  ): boolean {
    const list = this.enabledItems(menu);
    if (!list.length) return false;
    const i = from ? list.indexOf(from as HTMLElement) : -1;
    const idx =
      which === "first"
        ? 0
        : which === "last"
          ? list.length - 1
          : which === "next"
            ? (i + 1) % list.length
            : (i - 1 + list.length) % list.length;
    const target = list[idx]!;
    this.setRovingTabindex(menu, target);
    target.focus({ preventScroll });
    return true;
  }

  private applyInitialFocus(root: HTMLDivElement): void {
    this.cancelInitialFocusFrame();
    if (this.isDetached) {
      const targetMode = this.initialFocusTarget;
      const applyDetached = () => {
        if (targetMode === "first" || targetMode === "last") {
          if (!this.focusItem(root, targetMode, undefined, true)) {
            root.focus({ preventScroll: true });
          }
        } else {
          root.focus({ preventScroll: true });
        }
      };
      applyDetached();
      if (typeof requestAnimationFrame === "function") {
        this.initialFocusRaf = requestAnimationFrame(() => {
          this.initialFocusRaf = undefined;
          if (!this.open || !this.isConnected || !this.isDetached || this.root !== root) return;
          const active = this.shadowRoot?.activeElement ?? null;
          const docActive = this.getDeepActiveElement();
          const anchorTarget = getValidAnchorFocusTarget(this.anchor);
          const canRestore =
            docActive === anchorTarget ||
            (anchorTarget !== null && docActive !== null && composedContains(anchorTarget, docActive)) ||
            docActive === document.body ||
            docActive === null;
          if (targetMode === "popup") {
            if (active === null && canRestore) {
              root.focus({ preventScroll: true });
            }
          } else if (active === root || (active === null && canRestore)) {
            this.focusItem(root, targetMode, undefined, true);
          }
        });
      }
      return;
    }
    // A hover-opened menu leaves focus where it is while the pointer travels.
    if (!this.openedByHover) this.focusItem(root, this.focusLastOnOpen ? "last" : "first");
  }

  private menuOf(el: Element): HTMLElement {
    return el.closest<HTMLElement>(".menu")!;
  }

  private focusActiveOrEdgeItem(edge: "first" | "last"): boolean {
    if (!this.root) return false;
    const active = this.enabledItems(this.root).find((el) => el.tabIndex === 0);
    if (active) {
      active.focus({ preventScroll: true });
      return true;
    }
    return this.focusItem(this.root, edge, undefined, true);
  }

  private focusFirstCompanionControl(): boolean {
    const first = getTabbableElementsInside(this.companionElement)[0];
    if (!first) return false;
    first.focus({ preventScroll: true });
    return true;
  }

  private closeAll(
    focusTrigger: boolean,
    fromItem = false,
    reason: LustrousMenuOpenChangeReason = fromItem ? "item-press" : "imperative",
    sourceEvent?: Event,
  ): boolean {
    const prevClosedByItem = this.closedByItem;
    const prevClosedByEscape = this.closedByEscape;
    this.closedByItem = fromItem;
    this.closedByEscape = reason === "escape-key";
    const restoreFocus = () => {
      if (fromItem || (this.returnFocusOnEscape && reason === "escape-key")) {
        const target = this.validReturnFocusTarget();
        if (target) {
          target.focus({ preventScroll: true });
          return;
        }
      }
      if (focusTrigger) {
        if (this.trigger) {
          this.trigger.focus();
        } else if (this.isDetached && this.returnFocus !== false) {
          const deepActive = this.getDeepActiveElement();
          const shouldRestore =
            !fromItem ||
            deepActive === null ||
            (typeof document !== "undefined" && deepActive === document.body) ||
            this.isInsideMenuTree(deepActive);
          if (shouldRestore) {
            const target = this.validReturnFocusTarget() ?? getValidAnchorFocusTarget(this.anchor);
            target?.focus({ preventScroll: true });
          }
        }
      }
    };
    if (!this.requestOpenChange(false, reason, sourceEvent, restoreFocus)) {
      this.closedByItem = prevClosedByItem;
      this.closedByEscape = prevClosedByEscape;
      return false;
    }
    return true;
  }

  private findDesktopSubmenuByPath(items: readonly LustrousMenuItem[], targetPath: string): LustrousMenuSubmenuItem | null {
    const segments = targetPath.split("/");
    let currentItems: readonly LustrousMenuItem[] = items;
    let currentSub: LustrousMenuSubmenuItem | null = null;
    for (const seg of segments) {
      const dotParts = seg.split(".");
      let node: LustrousMenuItem | undefined;
      let list: readonly LustrousMenuItem[] = currentItems;
      for (let d = 0; d < dotParts.length; d++) {
        const idx = Number(dotParts[d]);
        if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) return null;
        node = list[idx];
        if (d < dotParts.length - 1) {
          if (!node || node.type !== "section") return null;
          list = node.items;
        }
      }
      if (!node || node.type !== "submenu") return null;
      currentSub = node;
      currentItems = node.items;
    }
    return currentSub;
  }

  private emitSubmenuOpenChange(entries: ReadonlyArray<LustrousMenuSubmenuItem>, open: boolean): void {
    let firstError: unknown;
    let hasError = false;
    const recordError = (err: unknown) => {
      if (!hasError) {
        firstError = err;
        hasError = true;
      }
    };
    for (const sub of entries) {
      try {
        sub.onOpenChange?.(open);
      } catch (err) {
        recordError(err);
      }
      try {
        const ev: LustrousMenuSubmenuOpenChangeEvent = new CustomEvent("lustrous-submenu-open-change", {
          detail: { ...(sub.id !== undefined ? { id: sub.id } : {}), label: sub.label, open },
          bubbles: false,
          composed: false,
        });
        this.dispatchEvent(ev);
      } catch (err) {
        recordError(err);
      }
    }
    if (hasError) throw firstError;
  }

  private notifySubmenusOnRootClose(mobileOpenSubs: readonly LustrousMenuSubmenuItem[]): void {
    let firstError: unknown;
    let hasError = false;
    try {
      this.closeAllDesktopSubs(true);
    } catch (err) {
      firstError = err;
      hasError = true;
    }
    if (mobileOpenSubs.length > 0) {
      try {
        this.emitSubmenuOpenChange([...mobileOpenSubs].reverse(), false);
      } catch (err) {
        if (!hasError) {
          firstError = err;
          hasError = true;
        }
      }
    }
    if (hasError) throw firstError;
  }

  private getDefaultOpenMobilePath(items: readonly LustrousMenuItem[], prefix = ""): string[] {
    for (let i = 0; i < items.length; i++) {
      const node = items[i]!;
      const itemKey = `${prefix}${i}`;
      if (node.type === "submenu" && node.defaultOpen && !node.disabled) {
        const subKey = node.id ?? itemKey;
        return [subKey, ...this.getDefaultOpenMobilePath(node.items)];
      }
      if (node.type === "section") {
        const secKey = node.id ?? itemKey;
        const secPath = this.getDefaultOpenMobilePath(node.items, `${secKey}/`);
        if (secPath.length > 0) return secPath;
      }
    }
    return [];
  }

  private findMobileSubmenuByKey(
    items: readonly LustrousMenuItem[],
    targetKey: string,
    prefix = "",
  ): LustrousMenuSubmenuItem | null {
    for (let i = 0; i < items.length; i++) {
      const node = items[i]!;
      const itemKey = `${prefix}${i}`;
      if (node.type === "submenu") {
        if ((node.id ?? itemKey) === targetKey) return node;
      } else if (node.type === "section") {
        const secKey = node.id ?? itemKey;
        const found = this.findMobileSubmenuByKey(node.items, targetKey, `${secKey}/`);
        if (found) return found;
      }
    }
    return null;
  }

  private resolveMobileState(): {
    activeSubmenu: LustrousMenuSubmenuItem | null;
    resolvedPath: string[];
    resolvedSubmenus: LustrousMenuSubmenuItem[];
    displayedItems: LustrousMenuItem[];
  } {
    if (!this.mobileViewport.matches || !this.open) {
      return { activeSubmenu: null, resolvedPath: [], resolvedSubmenus: [], displayedItems: this.items };
    }
    const candidatePath = this.mobileSubPath ?? this.getDefaultOpenMobilePath(this.items);
    let displayedItems = this.items;
    let activeSubmenu: LustrousMenuSubmenuItem | null = null;
    const resolvedPath: string[] = [];
    const resolvedSubmenus: LustrousMenuSubmenuItem[] = [];
    for (const seg of candidatePath) {
      const match = this.findMobileSubmenuByKey(displayedItems, seg);
      if (!match || match.disabled) break;
      activeSubmenu = match;
      resolvedPath.push(seg);
      resolvedSubmenus.push(match);
      displayedItems = match.items;
    }
    return { activeSubmenu, resolvedPath, resolvedSubmenus, displayedItems };
  }

  private openMobileSub(subKey: string, expectedDepth?: number): void {
    if (!this.open || !this.mobileViewport.matches) return;
    const { resolvedPath, displayedItems } = this.resolveMobileState();
    if (expectedDepth !== undefined && resolvedPath.length !== expectedDepth) return;
    const target = this.findMobileSubmenuByKey(displayedItems, subKey);
    if (!target || target.disabled) return;
    const gen = ++this.mobileSubGen;
    this.hideItemTooltip();
    this.suppressHoverUntil = performance.now() + 100;
    this.mobileSubPath = [...resolvedPath, subKey];
    void this.updateComplete.then(() => {
      if (!this.open || !this.isConnected || gen !== this.mobileSubGen) return;
      const backHeader = this.root?.querySelector<HTMLElement>(".mobile-sub-header");
      if (backHeader?.isConnected) {
        this.setRovingTabindex(this.root, backHeader);
        backHeader.focus();
      }
    });
    this.emitSubmenuOpenChange([target], true);
  }

  private popMobileSub(expectedDepth?: number): void {
    if (!this.open || !this.mobileViewport.matches) return;
    const { resolvedPath, resolvedSubmenus } = this.resolveMobileState();
    if (resolvedPath.length === 0) return;
    if (expectedDepth !== undefined && resolvedPath.length !== expectedDepth) return;
    const poppedKey = resolvedPath[resolvedPath.length - 1]!;
    const poppedSub = resolvedSubmenus[resolvedSubmenus.length - 1];
    const gen = ++this.mobileSubGen;
    this.hideItemTooltip();
    this.suppressHoverUntil = performance.now() + 100;
    this.mobileSubPath = resolvedPath.slice(0, -1);
    void this.updateComplete.then(() => {
      if (!this.open || !this.isConnected || gen !== this.mobileSubGen) return;
      const triggerEl = this.root?.querySelector<HTMLElement>(`.item[data-mobile-sub="${CSS.escape(poppedKey)}"]`);
      if (triggerEl?.isConnected) {
        this.setRovingTabindex(this.root, triggerEl);
        triggerEl.focus();
      }
    });
    if (poppedSub) {
      this.emitSubmenuOpenChange([poppedSub], false);
    }
  }

  private onMenuKeydown(e: KeyboardEvent): void {
    const item = (e.composedPath() as Element[]).find(
      (n) => n instanceof HTMLElement && n.classList?.contains("item"),
    ) as HTMLElement | undefined;
    const menu = e.currentTarget as HTMLElement;
    if (item && this.menuOf(item) !== menu) return;
    this.keyboardModality = true;
    this.suppressOutsideFocusOut = false;
    e.stopPropagation();
    const isSub = menu.dataset.path !== "root";

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        this.focusItem(menu, item ? "next" : "first", item);
        return;
      case "ArrowUp":
        e.preventDefault();
        this.focusItem(menu, item ? "prev" : "last", item);
        return;
      case "Home":
        e.preventDefault();
        this.focusItem(menu, "first");
        return;
      case "End":
        e.preventDefault();
        this.focusItem(menu, "last");
        return;
      case "Enter":
      case " ":
        if (item) {
          e.preventDefault();
          item.click();
        }
        return;
      case "Escape":
        if (!this.shortcutScope.canHandleEscape(e)) return;
        e.preventDefault();
        if (isSub) this.closeSub(menu.dataset.path!, true);
        else this.closeAll(true, false, "escape-key", e);
        return;
      case "Tab": {
        const deepActive = this.getDeepActiveElement();
        const activeNode = deepActive ?? (e.target instanceof Node ? e.target : null);
        const isPlainForwardTab =
          !e.defaultPrevented && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.isComposing;
        const isAtPopupTabEnd =
          !this.root ||
          !activeNode ||
          (composedContains(this.root, activeNode) && !hasNextTabbableInside(this.root, activeNode));
        if (isPlainForwardTab && isAtPopupTabEnd) {
          if (this.focusFirstCompanionControl()) {
            e.preventDefault();
            return;
          }
          if (this.isDetached) {
            const validAnchor = getValidAnchorFocusTarget(this.anchor);
            if (validAnchor) {
              e.preventDefault();
              this.closedByForwardTab = true;
              const advanceFocus = () => {
                const nextTabbable = findNextTabbableAfter(validAnchor, [this.root, this.companionElement]);
                if (nextTabbable) {
                  nextTabbable.focus();
                } else {
                  validAnchor.focus({ preventScroll: true });
                }
              };
              if (!this.requestOpenChange(false, "focus-out", e, advanceFocus)) {
                this.closedByForwardTab = false;
              }
              return;
            }
          }
        }
        this.closedByFocusOut = true;
        if (!this.closeAll(false, false, "focus-out", e)) {
          e.preventDefault();
          this.closedByFocusOut = false;
        }
        return;
      }
      default:
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          const rtl = getComputedStyle(this).direction === "rtl";
          const openKey = rtl ? "ArrowLeft" : "ArrowRight";
          const closeKey = rtl ? "ArrowRight" : "ArrowLeft";
          if (e.key === openKey && item?.dataset.mobileSub && item.getAttribute("aria-disabled") !== "true") {
            e.preventDefault();
            const depth = item.dataset.mobileDepth !== undefined ? Number(item.dataset.mobileDepth) : undefined;
            this.openMobileSub(item.dataset.mobileSub, depth);
          } else if (e.key === openKey && item?.dataset.sub && item.getAttribute("aria-disabled") !== "true") {
            e.preventDefault();
            this.openSub(item.dataset.sub, item, true);
          } else if (e.key === closeKey && !isSub && this.resolveMobileState().activeSubmenu) {
            e.preventDefault();
            this.popMobileSub();
          } else if (e.key === closeKey && isSub) {
            e.preventDefault();
            this.closeSub(menu.dataset.path!, true);
          }
        } else if (e.key.length === 1 && /\S/.test(e.key)) {
          const list = this.enabledItems(menu);
          const start = item ? list.indexOf(item) + 1 : 0;
          const k = e.key.toLowerCase();
          const match = [...list.slice(start), ...list.slice(0, start)].find((el) =>
            el.textContent!.trim().toLowerCase().startsWith(k),
          );
          if (match) {
            this.setRovingTabindex(menu, match);
            match.focus();
          }
        }
    }
  }

  private subPanel(path: string): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(`.menu[data-path="${path}"]`);
  }

  private openSub(path: string, itemEl: HTMLElement, focusFirst: boolean, notify = true): void {
    const wasOpen = this.openSubs.has(path);
    const siblingPaths = [...this.openSubs]
      .filter((p) => p !== path && !path.startsWith(`${p}/`))
      .sort((a, b) => b.split("/").length - a.split("/").length || b.length - a.length);
    const closedSiblings: LustrousMenuSubmenuItem[] = [];
    for (const p of siblingPaths) {
      const siblingPanel = this.subPanel(p);
      this.cleanups.get(p)?.();
      this.cleanups.delete(p);
      if (siblingPanel?.matches(":popover-open")) siblingPanel.hidePopover?.();
      if (notify) {
        const sub = this.findDesktopSubmenuByPath(this.items, p);
        if (sub) closedSiblings.push(sub);
      }
    }
    const nextSubs = new Set([...this.openSubs].filter((p) => !siblingPaths.includes(p)));
    const panel = this.subPanel(path);
    if (!panel) {
      this.openSubs = nextSubs;
      if (notify && closedSiblings.length > 0) this.emitSubmenuOpenChange(closedSiblings, false);
      return;
    }
    nextSubs.add(path);
    this.openSubs = nextSubs;
    const finishOpen = () => {
      if (!this.open || !this.isConnected || !this.openSubs.has(path) || !panel.isConnected) return;
      if (!panel.matches(":popover-open")) {
        panel.showPopover?.();
      }
      this.cleanups.get(path)?.();
      this.cleanups.set(
        path,
        autoPosition(itemEl, panel, () => ({
          side: "inline-end",
          align: "start",
          offset: 0,
          alignOffset: -8,
        })),
      );
      if (focusFirst) this.focusItem(panel, "first");
    };
    if (wasOpen) {
      finishOpen();
    } else {
      if (!panel.matches(":popover-open")) {
        panel.showPopover?.();
      }
      void this.updateComplete.then(finishOpen);
    }
    if (!notify) return;
    let firstError: unknown;
    let hasError = false;
    if (closedSiblings.length > 0) {
      try {
        this.emitSubmenuOpenChange(closedSiblings, false);
      } catch (err) {
        firstError = err;
        hasError = true;
      }
    }
    if (!wasOpen) {
      const openedSub = this.findDesktopSubmenuByPath(this.items, path);
      if (openedSub) {
        try {
          this.emitSubmenuOpenChange([openedSub], true);
        } catch (err) {
          if (!hasError) {
            firstError = err;
            hasError = true;
          }
        }
      }
    }
    if (hasError) throw firstError;
  }

  private closeSub(path: string, focusParent: boolean, notify = true): void {
    const toClose = [...this.openSubs]
      .filter((p) => p === path || p.startsWith(`${path}/`))
      .sort((a, b) => b.split("/").length - a.split("/").length || b.length - a.length);
    if (toClose.length === 0) {
      const panel = this.subPanel(path);
      this.cleanups.get(path)?.();
      this.cleanups.delete(path);
      if (panel?.matches(":popover-open")) panel.hidePopover?.();
      if (focusParent) this.renderRoot.querySelector<HTMLElement>(`.item[data-sub="${path}"]`)?.focus();
      return;
    }
    const closedItems: LustrousMenuSubmenuItem[] = [];
    for (const p of toClose) {
      const panel = this.subPanel(p);
      this.cleanups.get(p)?.();
      this.cleanups.delete(p);
      if (panel?.matches(":popover-open")) panel.hidePopover?.();
      if (notify) {
        const sub = this.findDesktopSubmenuByPath(this.items, p);
        if (sub) closedItems.push(sub);
      }
    }
    const closedSet = new Set(toClose);
    this.openSubs = new Set([...this.openSubs].filter((p) => !closedSet.has(p)));
    if (focusParent) this.renderRoot.querySelector<HTMLElement>(`.item[data-sub="${path}"]`)?.focus();
    if (notify && closedItems.length > 0) {
      this.emitSubmenuOpenChange(closedItems, false);
    }
  }

  private closeAllDesktopSubs(notify: boolean): void {
    const toClose = [...this.openSubs].sort((a, b) => b.split("/").length - a.split("/").length || b.length - a.length);
    if (toClose.length === 0) return;
    const closedItems: LustrousMenuSubmenuItem[] = [];
    for (const p of toClose) {
      const panel = this.subPanel(p);
      this.cleanups.get(p)?.();
      this.cleanups.delete(p);
      if (panel?.matches(":popover-open")) panel.hidePopover?.();
      if (notify) {
        const sub = this.findDesktopSubmenuByPath(this.items, p);
        if (sub) closedItems.push(sub);
      }
    }
    this.openSubs = new Set();
    if (notify && closedItems.length > 0) {
      this.emitSubmenuOpenChange(closedItems, false);
    }
  }

  private onPanelBeforeToggle(e: ToggleEvent): void {
    const panel = e.target as HTMLElement;
    if (panel.dataset.path !== "root" || e.newState !== "closed" || !this.open) return;
    this.dismissedAt = performance.now();
    if (this.openedByHover) {
      this.hoverDismissedAt = this.dismissedAt;
      this.hoverAbsorbClickOnDismiss = this.hoverAbsorbClick;
    } else {
      this.hoverAbsorbClickOnDismiss = false;
    }
    this.open = false;
  }

  private onPanelToggle(e: ToggleEvent): void {
    const panel = e.target as HTMLElement;
    const path = panel.dataset.path!;
    if (path === "root") {
      const nowOpen = e.newState === "open";
      if (nowOpen !== this.open) {
        if (!nowOpen) {
          this.dismissedAt = performance.now();
          if (this.openedByHover) {
            this.hoverDismissedAt = this.dismissedAt;
            this.hoverAbsorbClickOnDismiss = this.hoverAbsorbClick;
          } else {
            this.hoverAbsorbClickOnDismiss = false;
          }
        }
        this.open = nowOpen;
      }
    } else if (e.newState === "closed" && this.openSubs.has(path)) {
      this.closeSub(path, false);
    }
  }

  private activate(item: InteractiveItem, path: string, e: Event, el: HTMLElement): void {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    let value: boolean | undefined;
    let close = true;
    const prevActivating = this.activatingItem;
    this.activatingItem = true;
    try {
      switch (item.type) {
        case "submenu":
          if (el.dataset.mobileSub) {
            const depth = el.dataset.mobileDepth !== undefined ? Number(el.dataset.mobileDepth) : undefined;
            this.openMobileSub(el.dataset.mobileSub, depth);
            return;
          }
          if (this.openSubs.has(path)) this.closeSub(path, false);
          else this.openSub(path, el, (e as MouseEvent).detail === 0);
          return;
        case "action":
          item.onClick?.(e);
          close = item.closeOnClick ?? true;
          break;
        case "link":
          item.onClick?.(e);
          close = item.closeOnClick ?? true;
          break;
        case "selection":
          value = !item.selected;
          item.onSelect?.(value, item.id);
          close = item.selectionType === "single";
          break;
        case "toggle":
          value = !item.checked;
          item.onChange?.(value, item.id);
          close = item.closeOnClick ?? false;
          break;
      }
      this.dispatchEvent(
        new CustomEvent("lustrous-select", {
          detail: { item, id: item.id, value },
          bubbles: false,
          composed: false,
        }),
      );
    } finally {
      this.activatingItem = prevActivating;
    }
    if (close) this.closeAll((e as MouseEvent).detail === 0, true, "item-press", e);
  }

  private onItemHover(item: InteractiveItem, path: string, el: HTMLElement): void {
    if (performance.now() < this.suppressHoverUntil) return;
    this.keyboardModality = false;
    this.showItemTooltip(item, el, false);
    if (item.disabled) return;
    this.setRovingTabindex(this.menuOf(el), el);
    el.focus({ preventScroll: true });
    if (this.mobileViewport.matches) return;
    const level = path.split("/").slice(0, -1).join("/");
    for (const p of [...this.openSubs]) {
      const parent = p.split("/").slice(0, -1).join("/");
      if (parent === level && p !== path) this.closeSub(p, false);
    }
    if (item.type === "submenu") this.openSub(path, el, false);
  }

  private onItemLeave(): void {
    this.scheduleHideItemTooltip();
  }

  private onItemTipEnter = (): void => {
    this.pointerOverItemTip = true;
    clearTimeout(this.itemTipCloseTimer);
    this.itemTipCloseTimer = undefined;
    this.hoverIntent.onSurfaceEnter();
  };

  private onItemTipLeave = (e: PointerEvent): void => {
    this.pointerOverItemTip = false;
    this.scheduleHideItemTooltip();
    this.hoverIntent.onSurfaceLeave(e);
  };

  private onItemFocus(item: InteractiveItem, el: HTMLElement): void {
    this.showItemTooltip(item, el, true);
  }

  private onItemBlur(el: HTMLElement): void {
    if (!el.matches(":hover") && !this.pointerOverItemTip) this.hideItemTooltip();
  }

  private renderContent(item: InteractiveItem, lead: unknown, trail: unknown, nudge = false): TemplateResult {
    const lines = item.descriptionMaxLines ?? 1;
    const label = html`<span class="label">${item.label}</span>`;
    const isNudge = nudge || Boolean(item.reserveLeadingSpace);
    const leading =
      lead && lead !== nothing
        ? html`<span class="lead ${isNudge ? "nudge" : ""}">${lead}</span>`
        : isNudge
          ? html`<span class="lead nudge"></span>`
          : nothing;
    return html`${leading}
      <span class="text"
        >${item.badge
          ? html`<span class="label-row"
              >${label}<lustrous-badge class=${ifDefined(item.badgeTone === "accent" ? "accent" : undefined)}
                >${item.badge}</lustrous-badge
              ></span
            >`
          : label}${item.description
          ? html`<span class="desc lines-${lines}">${item.description}</span>`
          : nothing}</span
      >
      ${trail && trail !== nothing ? html`<span class="trail">${trail}</span>` : nothing}`;
  }

  private renderItem(
    item: LustrousMenuItem,
    path: string,
    roving: { assigned: boolean },
    mobileKeyPrefix = path,
    mobileDepth = 0,
  ): TemplateResult | typeof nothing {
    if (item.type === "divider") return html`<div class="divider" role="separator"></div>`;
    if (item.type === "header") return nothing;
    if (item.type === "section") {
      const id = `s-${path.replaceAll("/", "-").replaceAll(".", "_")}`;
      const secKey = item.id ?? mobileKeyPrefix;
      return html`<div class="group" role="group" aria-labelledby=${item.label ? id : nothing}>
        ${item.label ? html`<div class="header" id=${id} role="presentation">${item.label}</div>` : nothing}
        ${this.renderItems(item.items, path, ".", roving, `${secKey}/`, mobileDepth)}
      </div>`;
    }

    const hasTooltip = Boolean(item.tooltip?.trim());
    const focusable = !item.disabled || hasTooltip;
    const tabIdx = focusable && !roving.assigned ? ((roving.assigned = true), "0") : "-1";
    const bgAttr = item.background && item.background !== "none" ? item.background : undefined;
    const icon = item.icon ? renderIcon(item.icon, "s") : nothing;
    const trailIcon = !item.trailingIcon
      ? nothing
      : item.trailingIconVisibility === "interaction"
        ? html`<span class="hover-trail">${renderIcon(item.trailingIcon, "s")}</span>`
        : renderIcon(item.trailingIcon, "s");
    const shortcut = "shortcut" in item && item.shortcut ? html`<span class="shortcut">${item.shortcut}</span>` : nothing;
    const customTrail = item.trailingContent ?? nothing;
    const trailingAdornment =
      shortcut !== nothing || trailIcon !== nothing || customTrail !== nothing
        ? html`${shortcut}${trailIcon}${customTrail}`
        : nothing;

    const common = (
      role: string,
      cls: string,
      content: TemplateResult,
      extra: Record<string, string | undefined> = {},
    ) => html`<div
      part="item"
      class="item ${cls}"
      data-bg=${ifDefined(bgAttr)}
      data-has-tooltip=${hasTooltip ? "" : nothing}
      role=${role}
      tabindex=${tabIdx}
      aria-label=${ifDefined(item.ariaLabel)}
      aria-haspopup=${ifDefined(extra.hasPopup)}
      aria-disabled=${item.disabled ? "true" : nothing}
      aria-checked=${ifDefined(extra.checked)}
      @click=${(e: Event) => this.activate(item, path, e, e.currentTarget as HTMLElement)}
      @pointerenter=${(e: PointerEvent) => this.onItemHover(item, path, e.currentTarget as HTMLElement)}
      @pointerleave=${() => this.onItemLeave()}
      @focusin=${(e: FocusEvent) => this.onItemFocus(item, e.currentTarget as HTMLElement)}
      @focusout=${(e: FocusEvent) => this.onItemBlur(e.currentTarget as HTMLElement)}
    >
      ${content}
    </div>`;

    switch (item.type) {
      case "action":
        return common("menuitem", item.destructive ? "destructive" : "", this.renderContent(item, icon, trailingAdornment), {
          hasPopup: item.ariaHasPopup,
        });
      case "link": {
        const isActive = !item.disabled && (item.active !== undefined ? item.active : item.ariaCurrent === "page");
        const resolvedAriaCurrent = isActive ? (item.ariaCurrent ?? "page") : undefined;
        return html`<a
          part="item"
          class="item ${isActive ? (bgAttr ? "selected-bg" : "selected") : ""}"
          data-bg=${ifDefined(bgAttr)}
          data-has-tooltip=${hasTooltip ? "" : nothing}
          role="menuitem"
          tabindex=${tabIdx}
          href=${ifDefined(item.disabled ? undefined : sanitizeHref(item.href))}
          target=${ifDefined(item.target)}
          rel=${ifDefined(resolveLinkRel(item.target, item.rel))}
          aria-label=${ifDefined(item.ariaLabel)}
          aria-disabled=${item.disabled ? "true" : nothing}
          aria-current=${ifDefined(resolvedAriaCurrent)}
          @click=${(e: Event) => this.activate(item, path, e, e.currentTarget as HTMLElement)}
          @pointerenter=${(e: PointerEvent) => this.onItemHover(item, path, e.currentTarget as HTMLElement)}
          @pointerleave=${() => this.onItemLeave()}
          @focusin=${(e: FocusEvent) => this.onItemFocus(item, e.currentTarget as HTMLElement)}
          @focusout=${(e: FocusEvent) => this.onItemBlur(e.currentTarget as HTMLElement)}
          >${this.renderContent(item, icon, trailingAdornment)}</a
        >`;
      }
      case "selection": {
        const check = renderIcon("checkSmall", "s");
        const multi = item.selectionType === "multi";
        const content = item.icon
          ? this.renderContent(item, icon, item.selected ? check : trailingAdornment)
          : this.renderContent(item, item.selected ? check : nothing, trailingAdornment, true);
        return common(multi ? "menuitemcheckbox" : "menuitemradio", item.selected && bgAttr ? "selected-bg" : "", content, {
          checked: item.selected ? "true" : "false",
        });
      }
      case "toggle": {
        const checked = item.partial ? "mixed" : item.checked ? "true" : "false";
        const selectedCls = item.checked && bgAttr ? "selected-bg" : "";
        if (item.control === "checkbox") {
          const mark = item.partial
            ? renderIcon("remove", "s")
            : item.checked
              ? renderIcon("check", "s")
              : nothing;
          const trail = trailingAdornment !== nothing ? html`${trailingAdornment}${mark}` : mark;
          return common("menuitemcheckbox", selectedCls, this.renderContent(item, icon, trail), { checked });
        }
        const sw = html`<lustrous-switch
          size="s"
          ?checked=${item.checked}
          ?disabled=${item.disabled}
          decorative
        ></lustrous-switch>`;
        const trail = trailingAdornment !== nothing ? html`${trailingAdornment}${sw}` : sw;
        return common("menuitemcheckbox", selectedCls, this.renderContent(item, icon, trail), { checked });
      }
      case "submenu": {
        if (this.mobileViewport.matches) {
          const subKey = item.id ?? mobileKeyPrefix;
          return html`<div
            part="item"
            class="item"
            data-bg=${ifDefined(bgAttr)}
            data-has-tooltip=${hasTooltip ? "" : nothing}
            data-mobile-sub=${subKey}
            data-mobile-depth=${mobileDepth}
            role="menuitem"
            tabindex=${tabIdx}
            aria-label=${ifDefined(item.ariaLabel)}
            aria-haspopup="menu"
            aria-expanded="false"
            aria-disabled=${item.disabled ? "true" : nothing}
            @click=${(e: Event) => this.activate(item, path, e, e.currentTarget as HTMLElement)}
            @pointerenter=${(e: PointerEvent) => this.onItemHover(item, path, e.currentTarget as HTMLElement)}
            @pointerleave=${() => this.onItemLeave()}
            @focusin=${(e: FocusEvent) => this.onItemFocus(item, e.currentTarget as HTMLElement)}
            @focusout=${(e: FocusEvent) => this.onItemBlur(e.currentTarget as HTMLElement)}
          >
            ${this.renderContent(item, icon, html`${trailingAdornment}${renderIcon("chevronRight", "s")}`)}
          </div>`;
        }
        const isOpen = this.openSubs.has(path);
        return html`<div class="sub" role="none">
          <div
            part="item"
            class="item ${isOpen ? "sub-open" : ""}"
            data-bg=${ifDefined(bgAttr)}
            data-has-tooltip=${hasTooltip ? "" : nothing}
            role="menuitem"
            tabindex=${tabIdx}
            data-sub=${path}
            data-default-open=${item.defaultOpen && !item.disabled ? "" : nothing}
            aria-label=${ifDefined(item.ariaLabel)}
            aria-haspopup="menu"
            aria-expanded=${isOpen ? "true" : "false"}
            aria-disabled=${item.disabled ? "true" : nothing}
            @click=${(e: Event) => this.activate(item, path, e, e.currentTarget as HTMLElement)}
            @pointerenter=${(e: PointerEvent) => this.onItemHover(item, path, e.currentTarget as HTMLElement)}
            @pointerleave=${() => this.onItemLeave()}
            @focusin=${(e: FocusEvent) => this.onItemFocus(item, e.currentTarget as HTMLElement)}
            @focusout=${(e: FocusEvent) => this.onItemBlur(e.currentTarget as HTMLElement)}
          >
            ${this.renderContent(item, icon, html`${trailingAdornment}${renderIcon("chevronRight", "s")}`)}
          </div>
          ${this.renderList(item.items, path, item.label)}
        </div>`;
      }
    }
  }

  private renderItems(
    items: LustrousMenuItem[],
    path: string,
    sep: "/" | ".",
    roving: { assigned: boolean },
    mobileKeyPrefix = "",
    mobileDepth = 0,
  ): TemplateResult[] {
    const chunks: TemplateResult[] = [];
    let group: { header: LustrousMenuHeaderItem; id: string; items: TemplateResult[] } | undefined;
    const flush = () => {
      if (!group) return;
      chunks.push(html`<div class="group" role="group" aria-labelledby=${group.id}>
        <div class="header" id=${group.id} role="presentation">${group.header.label}</div>
        ${group.items}
      </div>`);
      group = undefined;
    };

    items.forEach((item, i) => {
      const p = path === "root" ? `${i}` : `${path}${sep}${i}`;
      const mKey = `${mobileKeyPrefix}${i}`;
      if (item.type === "header") {
        flush();
        group = { header: item, id: `h-${p.replaceAll("/", "-").replaceAll(".", "_")}`, items: [] };
        return;
      }
      if (item.type === "divider" || item.type === "section") flush();
      const r = this.renderItem(item, p, roving, mKey, mobileDepth);
      if (r === nothing) return;
      if (group) group.items.push(r as TemplateResult);
      else chunks.push(r as TemplateResult);
    });
    flush();
    return chunks;
  }

  private renderList(items: LustrousMenuItem[], path: string, label: string): TemplateResult {
    const isRoot = path === "root";
    const isActive = isRoot ? this.open : this.open && this.openSubs.has(path);
    const mobileState = isRoot && isActive ? this.resolveMobileState() : null;
    const effectiveItems = mobileState ? mobileState.displayedItems : items;
    const mobileDepth = mobileState ? mobileState.resolvedPath.length : 0;
    const roving = { assigned: false };
    const backHeader = mobileState?.activeSubmenu
      ? (() => {
          const tabIdx = !roving.assigned ? ((roving.assigned = true), "0") : "-1";
          return html`<div
              part="item back-button"
              class="item mobile-sub-header"
              role="menuitem"
              tabindex=${tabIdx}
              @click=${() => this.popMobileSub(mobileDepth)}
              @pointerenter=${(e: PointerEvent) => {
                if (performance.now() < this.suppressHoverUntil) return;
                this.keyboardModality = false;
                const el = e.currentTarget as HTMLElement;
                this.setRovingTabindex(this.menuOf(el), el);
                el.focus({ preventScroll: true });
              }}
            >
              <span class="lead">${renderIcon("arrowBack", "s", getLustrousLabels().backToMainMenu)}</span>
              <span class="text"><span class="label">${mobileState.activeSubmenu.label}</span></span>
            </div>
            <div class="divider" role="separator"></div>`;
        })()
      : nothing;
    const chunks = isActive ? this.renderItems(effectiveItems, path, "/", roving, "", mobileDepth) : nothing;
    const panelCls = `menu${this.effectiveCompact ? " compact" : ""}${this.effectiveGlass ? " glass" : ""}`;
    return html`<div
      part="menu"
      class=${panelCls}
      role="menu"
      tabindex=${roving.assigned ? "-1" : "0"}
      data-path=${path}
      data-lustrous-shortcut-scope=""
      popover="manual"
      aria-label=${label || nothing}
      @keydown=${this.onMenuKeydown}
      @focusin=${isRoot ? this.onPanelFocusIn : nothing}
      @focusout=${isRoot ? this.onMenuFocusOut : nothing}
      @beforetoggle=${this.onPanelBeforeToggle}
      @toggle=${this.onPanelToggle}
      @pointerenter=${isRoot ? this.onPanelEnter : nothing}
      @pointerleave=${isRoot ? this.onPanelLeave : nothing}
    >
      ${backHeader}
      ${chunks}
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const mobileChanged = this.lastNavCacheMobile !== this.mobileViewport.matches;
    this.lastNavCacheMobile = this.mobileViewport.matches;
    if (
      mobileChanged ||
      changed.has("items") ||
      changed.has("open") ||
      changed.has("openSubs") ||
      changed.has("mobileSubPath") ||
      changed.has("density") ||
      changed.has("inheritedDensity") ||
      changed.has("width") ||
      changed.has("minWidth") ||
      changed.has("maxWidth")
    ) {
      this.invalidateNavigationCaches();
    }
    this.syncTriggerFromSlot();
    const root = this.root;
    if (!changed.has("open")) {
      if (this.open && root?.matches(":popover-open")) {
        if (POSITION_PROPS.some((prop) => changed.has(prop))) {
          this.positionRoot();
        }
        if (changed.has("anchor")) {
          this.startScopeObserver();
        }
        if (changed.has("companionElement")) {
          this.syncCompanionKeydownListener();
        }
        if (this.mobileViewport.matches && this.openSubs.size > 0) {
          this.closeAllDesktopSubs(false);
        }
      }
      return;
    }
    if (this.open && this.isScopeHidden()) {
      this.requestOpenChange(false, "anchor-hidden");
      if (!this.open) return;
    }
    this.syncTriggerAria();
    const wasOpen = changed.get("open") === true;
    if (this.open && root && !root.matches(":popover-open")) {
      if (!this.isConnected || !root.isConnected) return;
      root.showPopover?.();
      this.positionRoot();
      this.startScopeObserver();
      this.startOpenListeners();
      document.dispatchEvent(new CustomEvent(LUSTROUS_MENU_OPENED_EVENT, { detail: { source: this } }));
      if (!this.open || !this.isConnected) return;
      this.applyInitialFocus(root);
      this.focusLastOnOpen = false;
      for (const el of root.querySelectorAll<HTMLElement>(".item[data-sub][data-default-open]")) {
        if (el.dataset.sub) this.openSub(el.dataset.sub, el, false, false);
      }
    } else if (!this.open) {
      this.mobileSubGen++;
      this.cancelInitialFocusFrame();
      this.openedByHover = false;
      this.hoverAbsorbClick = false;
      this.hoverIntent.reset();
      this.hideItemTooltip();
      this.stopScopeObserver();
      this.stopOpenListeners();
      this.closeAllDesktopSubs(false);
      this.cleanups.get("root")?.();
      this.cleanups.delete("root");
      const wasDetached = this.isDetached;
      const deepActive = this.getDeepActiveElement();
      const focusInCompanion = deepActive !== null && this.isInsideCompanion(deepActive);
      const focusInside = this.renderRoot.querySelector(".menu:focus-within") !== null || focusInCompanion;
      const focusLostToBody =
        wasDetached &&
        typeof document !== "undefined" &&
        (document.activeElement === document.body || document.activeElement === null);
      const wasClosedByItem = this.closedByItem;
      const wasClosedByHide = this.closedByHide;
      const wasClosedByForwardTab = this.closedByForwardTab;
      const wasClosedByEscape = this.closedByEscape;
      const wasClosedByOutsidePress = this.closedByOutsidePress;
      const wasClosedByFocusOut = this.closedByFocusOut;
      this.closedByItem = false;
      this.closedByHide = false;
      this.closedByForwardTab = false;
      this.closedByEscape = false;
      this.closedByOutsidePress = false;
      this.closedByFocusOut = false;
      if (root?.matches(":popover-open")) root.hidePopover?.();
      if (wasOpen) {
        if (wasClosedByForwardTab) {
          // Forward Tab already moved focus past the trigger/anchor (or onto it if nothing follows).
        } else if (wasClosedByItem || wasClosedByHide || (this.returnFocusOnEscape && wasClosedByEscape)) {
          const customTarget = this.validReturnFocusTarget();
          if (customTarget) {
            customTarget.focus({ preventScroll: true });
          } else if (this.trigger && focusInside && this.returnFocus !== false) {
            this.trigger.focus();
          } else if (
            (wasClosedByHide || wasClosedByEscape) &&
            wasDetached &&
            this.returnFocus !== false &&
            (focusInside || focusLostToBody)
          ) {
            getValidAnchorFocusTarget(this.anchor)?.focus({ preventScroll: true });
          }
        } else if (wasDetached && !wasClosedByOutsidePress && !wasClosedByFocusOut && (focusInside || focusLostToBody)) {
          if (this.returnFocus !== false) {
            const target = this.validReturnFocusTarget() ?? getValidAnchorFocusTarget(this.anchor);
            target?.focus({ preventScroll: true });
          }
        } else if (focusInside && !wasClosedByOutsidePress && !wasClosedByFocusOut && this.returnFocus !== false) {
          this.trigger?.focus();
        }
      }
    }
    if (changed.get("open") !== undefined) {
      this.dispatchEvent(
        new CustomEvent("lustrous-toggle", { detail: { open: this.open }, bubbles: false, composed: false }),
      );
    }
  }

  protected override render() {
    const label =
      this.label || this.trigger?.getAttribute("aria-label") || this.trigger?.textContent?.trim() || "Menu";
    return html`<slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>${this.renderList(
        this.items,
        "root",
        label,
      )}${this.open
        ? html`<lustrous-tooltip
            class="item-tip"
            @pointerenter=${this.onItemTipEnter}
            @pointerleave=${this.onItemTipLeave}
            @lustrous-toggle=${(e: CustomEvent<{ open: boolean }>) => {
              e.stopPropagation();
              if (!e.detail.open) {
                this.itemTipOpen = false;
                if (this.itemTip) this.itemTip.open = false;
              }
            }}
          ></lustrous-tooltip>`
        : nothing}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-menu": LustrousMenu;
  }
  interface HTMLElementEventMap {
    "lustrous-select": LustrousMenuSelectEvent;
    "lustrous-open-change": LustrousMenuOpenChangeEvent;
    "lustrous-submenu-open-change": LustrousMenuSubmenuOpenChangeEvent;
  }
}
