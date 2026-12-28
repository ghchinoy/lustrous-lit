import { css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { composedContains } from "../../internal/floating.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousType } from "../../theme/theme.js";
import {
  lustrousButtonStyles,
  type LustrousButtonShape,
  type LustrousButtonSize,
} from "../lustrous-button/button-base.js";
import { chevronDown } from "../../icons/chevronDown.js";
import { registerCoreLustrousIcons, renderIcon } from "../../icons/runtime.js";

registerCoreLustrousIcons({ chevronDown });
import "../lustrous-menu/lustrous-menu.js";
import type { LustrousMenuItem } from "../lustrous-menu/lustrous-menu.js";

export type LustrousSplitButtonVariant = "tonal" | "accent" | "outline" | "bright";
export type LustrousSplitButtonSize = LustrousButtonSize;

export interface LustrousSplitButtonAction {
  readonly id?: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export type LustrousSplitButtonActionEvent<
  A extends LustrousSplitButtonAction = LustrousSplitButtonAction,
> = CustomEvent<{
  action: A;
  index: number;
}>;

/**
 * `<lustrous-split-button>` — Primary action button joined to a trailing caret `<lustrous-menu>` trigger.
 *
 * - `actions[0]` renders as the primary face button; the caret menu lists all actions with the
 *   default face action marked by a leading check icon.
 * - Variants: `tonal` (default), `accent`, `outline`, `bright`.
 * - Sizes: `m` (44px, default), `s` (36px), `xs` (28px).
 *
 * @fires lustrous-action - `CustomEvent<{ action, index }>` when the face or a menu action is activated.
 * @csspart face - The primary action `<button>`.
 * @csspart caret - The trailing menu-trigger `<button>`.
 * @csspart menu - The dropdown `<lustrous-menu>` panel.
 * @csspart item - Each interactive menu item inside the dropdown.
 */
@customElement("lustrous-split-button")
export class LustrousSplitButton extends LustrousElement {
  static override styles = [
    ...lustrousButtonStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        border-radius: var(--lustrous-radius-m);
        flex-shrink: 0;
        vertical-align: middle;
      }
      :host([shape="pill"]) {
        border-radius: var(--lustrous-radius-full);
      }
      lustrous-menu {
        display: inline-flex;
      }
      .btn {
        width: auto;
      }
      .btn:focus-visible {
        z-index: 1;
      }
      .size-m {
        height: 44px;
      }
      .size-s {
        height: 36px;
      }
      .size-xs {
        height: 28px;
        gap: var(--lustrous-space-xs);
        ${lustrousType("body-small-emphasized")}
      }
      .face {
        border-start-start-radius: var(--lustrous-radius-m);
        border-end-start-radius: var(--lustrous-radius-m);
        border-start-end-radius: var(--lustrous-radius-none);
        border-end-end-radius: var(--lustrous-radius-none);
      }
      :host([shape="pill"]) .face {
        border-start-start-radius: var(--lustrous-radius-full);
        border-end-start-radius: var(--lustrous-radius-full);
      }
      .size-m.face {
        padding-inline: var(--lustrous-space-l) var(--lustrous-space-m);
      }
      .size-s.face {
        padding-inline: var(--lustrous-space-m) var(--lustrous-space-s);
      }
      .size-xs.face {
        padding-inline: var(--lustrous-space-s) var(--lustrous-space-xs);
      }
      .caret {
        border-start-start-radius: var(--lustrous-radius-none);
        border-end-start-radius: var(--lustrous-radius-none);
        border-start-end-radius: var(--lustrous-radius-m);
        border-end-end-radius: var(--lustrous-radius-m);
        padding-inline: var(--lustrous-space-s);
      }
      :host([shape="pill"]) .caret {
        border-start-end-radius: var(--lustrous-radius-full);
        border-end-end-radius: var(--lustrous-radius-full);
      }
      .caret:not(.variant-outline) {
        border-inline-start: 1px solid color-mix(in srgb, currentColor 20%, transparent);
      }
      .caret.variant-outline {
        margin-inline-start: -1px;
      }
      .size-xs.caret {
        padding-inline: var(--lustrous-space-xs);
      }
    `,
  ];

  @property({ attribute: false }) actions: readonly LustrousSplitButtonAction[] = [];
  @property({ attribute: false }) onAction?: (action: LustrousSplitButtonAction, index: number) => void;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ reflect: true }) size: LustrousSplitButtonSize = "m";
  @property({ reflect: true }) variant: LustrousSplitButtonVariant = "tonal";
  @property({ reflect: true }) shape: LustrousButtonShape = "rounded";
  @property({ attribute: "caret-aria-label" }) caretAriaLabel = "";

  @state() private menuOpen = false;
  @state() private hasOpenedMenu = false;
  @state() private menuInitialFocus: "first" | "last" = "first";
  @query("[part=caret]") private caretBtn?: HTMLButtonElement;

  private cachedMenuActions?: readonly LustrousSplitButtonAction[];
  private cachedMenuDisabled?: boolean;
  private cachedMenuItems: LustrousMenuItem[] = [];

  override addEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (
      this: HTMLElement,
      ev: K extends "lustrous-action" ? LustrousSplitButtonActionEvent : HTMLElementEventMap[K],
    ) => unknown,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void {
    if (listener) super.addEventListener(type, listener, options);
  }

  private emit(action: LustrousSplitButtonAction | undefined, index: number): void {
    if (!action || this.disabled || action.disabled) return;
    this.onAction?.(action, index);
    this.dispatchEvent(
      new CustomEvent("lustrous-action", {
        detail: { action, index },
        bubbles: false,
        composed: false,
      }),
    );
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("disabled") && this.disabled && this.menuOpen) {
      this.menuOpen = false;
    }
  }

  private getMenuItems(): LustrousMenuItem[] {
    if (this.cachedMenuActions === this.actions && this.cachedMenuDisabled === this.disabled) {
      return this.cachedMenuItems;
    }
    this.cachedMenuActions = this.actions;
    this.cachedMenuDisabled = this.disabled;
    this.cachedMenuItems = this.actions.map((action, index) => ({
      type: "action",
      id: action.id ?? action.label,
      label: action.label,
      icon: index === 0 ? "checkSmall" : undefined,
      reserveLeadingSpace: true,
      disabled: this.disabled || Boolean(action.disabled),
      onClick: () => this.emit(action, index),
    }));
    return this.cachedMenuItems;
  }

  private isEventOnCaret(target: EventTarget | null | undefined, ev?: Event): boolean {
    if (!this.caretBtn) return false;
    if (ev && typeof ev.composedPath === "function" && ev.composedPath().includes(this.caretBtn)) {
      return true;
    }
    return target instanceof Node && composedContains(this.caretBtn, target);
  }

  private openMenu(focusTarget: "first" | "last"): void {
    if (this.disabled) return;
    this.menuInitialFocus = focusTarget;
    this.hasOpenedMenu = true;
    this.menuOpen = true;
  }

  private onCaretClick = (): void => {
    if (this.disabled) return;
    if (this.menuOpen) {
      this.menuOpen = false;
    } else {
      this.openMenu("first");
    }
  };

  private onCaretKeydown = (e: KeyboardEvent): void => {
    if (this.disabled) return;
    if (this.menuOpen) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.menuOpen = false;
        this.caretBtn?.focus({ preventScroll: true });
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.openMenu("first");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.openMenu("last");
    }
  };

  private onMenuOpenChange = (e: Event): void => {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    const ev = e as CustomEvent<{ open: boolean; reason: string; sourceEvent?: Event }>;
    if (!ev.detail.open) {
      const source = ev.detail.sourceEvent;
      const pressedCaret =
        ev.detail.reason === "outside-press" &&
        (!(source instanceof MouseEvent) || source.button === 0) &&
        this.isEventOnCaret(source?.target, source);
      const related = source && "relatedTarget" in source ? (source as FocusEvent).relatedTarget : null;
      const focusedCaret = ev.detail.reason === "focus-out" && this.isEventOnCaret(related);
      if (pressedCaret || focusedCaret) {
        ev.preventDefault();
        return;
      }
    }
    this.menuOpen = ev.detail.open;
  };

  private onMenuToggle = (e: CustomEvent<{ open: boolean }>): void => {
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (this.menuOpen !== e.detail.open) {
      this.menuOpen = e.detail.open;
    }
  };

  protected override render() {
    const faceAction = this.actions[0];
    const faceLabel = faceAction?.label ?? "";
    const faceDisabled = this.disabled || !faceAction || Boolean(faceAction.disabled);
    const caretLabel = this.caretAriaLabel || (faceLabel ? `More options for ${faceLabel}` : "More options");
    const iconSize = this.size === "xs" ? "xs" : "s";
    const baseCls = `btn focus-ring state-layer variant-${this.variant} size-${this.size}`;
    const faceCls = `${baseCls} face ${faceDisabled ? "disabled" : ""}`;
    const caretCls = `${baseCls} caret ${this.disabled ? "disabled" : ""}`;

    return html`
      <button
        part="face"
        class=${faceCls}
        type="button"
        ?disabled=${faceDisabled}
        @click=${() => this.emit(faceAction, 0)}
      >
        ${faceLabel}
      </button>
      <button
        part="caret"
        class=${caretCls}
        type="button"
        aria-label=${caretLabel}
        aria-haspopup="menu"
        aria-expanded=${this.menuOpen ? "true" : "false"}
        ?disabled=${this.disabled}
        @click=${this.onCaretClick}
        @keydown=${this.onCaretKeydown}
      >
        ${renderIcon("chevronDown", iconSize)}
      </button>
      ${this.hasOpenedMenu
        ? html`<lustrous-menu
            exportparts="menu, item"
            label=${caretLabel}
            .anchor=${this}
            ?open=${this.menuOpen}
            initial-focus-target=${this.menuInitialFocus}
            .returnFocus=${this.caretBtn ?? null}
            return-focus-on-escape
            .items=${this.getMenuItems()}
            @lustrous-open-change=${this.onMenuOpenChange}
            @lustrous-toggle=${this.onMenuToggle}
          ></lustrous-menu>`
        : nothing}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-split-button": LustrousSplitButton;
  }
}
