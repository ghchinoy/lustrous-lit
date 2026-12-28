import { css, html, nothing, render, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { AriaDescriptionBinder } from "../../internal/a11y.js";
import { estimateProseDirection, renderIsolatedTechnicalTokens, resolveDirection } from "../../internal/bidi.js";
import { DocumentListenersController } from "../../internal/document-listeners.js";
import { autoPosition, type FloatingAlign, type FloatingSide } from "../../internal/floating.js";
import { HoverIntentController } from "../../internal/hover-intent.js";
import { playExpandIn } from "../../internal/motion.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { LustrousShortcutScopeController } from "../../internal/shortcut-scope.js";
import { lustrousBase, lustrousType } from "../../theme/theme.js";

export type LustrousTooltipSide = FloatingSide;

let uid = 0;

/**
 * `<lustrous-tooltip>` — Brief non-interactive hover/focus tooltip rendered in the
 * browser's top layer (`popover="manual"`). Supports `only-when-truncated` and BiDi text.
 *
 * @slot - Trigger element.
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` when opened or closed.
 * @cssprop --lustrous-tooltip-max-width - Maximum bubble width (default 200px).
 */
@customElement("lustrous-tooltip")
export class LustrousTooltip extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: inline-block;
        text-align: inherit;
      }
      ::slotted([slot="bubble"]) {
        position: fixed;
        inset: auto;
        margin: 0;
        border: 0;
        box-sizing: border-box;
        min-width: 40px;
        min-height: 26px;
        max-width: var(--lustrous-tooltip-max-width);
        max-height: 40vh;
        overflow: hidden;
        padding: var(--lustrous-space-xs) var(--lustrous-space-m);
        border-radius: var(--lustrous-radius-s);
        background-color: var(--lustrous-color-on-surface);
        color: var(--lustrous-color-surface);
        text-align: center;
        overflow-wrap: anywhere;
        pointer-events: auto;
        user-select: none;
        z-index: var(--lustrous-z-tooltip);
        transform-origin: var(--_lustrous-transform-origin, center);
        box-shadow: var(--lustrous-elevation-level1);
        ${lustrousType("body-small")}
      }
      ::slotted([slot="bubble"]:not(:popover-open)) {
        display: none;
      }
      @media (forced-colors: active) {
        ::slotted([slot="bubble"]) {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  @property() content = "";
  @property({ reflect: true }) side: LustrousTooltipSide = "top";
  @property({ reflect: true }) align: FloatingAlign = "center";
  @property({ type: Number }) offset = 6;
  @property({ type: Number }) delay = 0;
  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({
    reflect: true,
    attribute: "only-when-truncated",
    converter: {
      fromAttribute: (v: string | null) => v !== null && v !== "false",
      toAttribute: (v: boolean | Element | null) => (v ? "" : null),
    },
  })
  onlyWhenTruncated: boolean | Element | null = false;
  @property({ attribute: false }) truncationTarget?: Element | null;
  @property({ attribute: false }) anchor?: Element | null;
  @property({ type: Boolean, reflect: true }) open = false;

  @state() protected trigger?: HTMLElement;
  protected bubble?: HTMLDivElement;
  protected readonly bubbleId = `lustrous-tooltip-${++uid}`;
  private bubbleListenersAttached = false;
  private lastFilledBubble?: HTMLElement;
  private lastFilledContent?: string;
  private cleanupPosition?: () => void;
  private focusedByKeyboard = false;
  private readonly ariaDesc = new AriaDescriptionBinder();
  private readonly shortcutScope = new LustrousShortcutScopeController(this, { active: false });
  private readonly documentListeners = new DocumentListenersController(this, {
    active: false,
    listeners: [{ type: "keydown", listener: (e) => this.onKeydown(e), options: true }],
  });
  private readonly hoverIntent = new HoverIntentController(this, {
    openDelay: () => this.delay,
    closeDelay: () => 0,
    canOpen: () => this.enabled && this.isTruncated(),
    canClose: () => this.open && !this.anchor?.matches?.(":hover"),
    isFocusInside: () => this.focusedByKeyboard,
    onOpen: () => {
      if (this.enabled && this.isTruncated()) this.open = true;
    },
    onClose: () => {
      this.open = false;
    },
  });

  private ensureBubble(): HTMLDivElement | undefined {
    if (typeof document === "undefined") return undefined;
    if (!this.bubble) {
      this.bubble = document.createElement("div");
      this.bubble.slot = "bubble";
      this.bubble.id = this.bubbleId;
      this.bubble.setAttribute("role", "tooltip");
      this.bubble.setAttribute("popover", "manual");
    }
    if (!this.bubble.isConnected && this.isConnected) {
      this.append(this.bubble);
    }
    if (!this.bubbleListenersAttached) {
      this.bubble.addEventListener("pointerenter", this.onBubbleEnter);
      this.bubble.addEventListener("pointerleave", this.onBubbleLeave);
      this.bubbleListenersAttached = true;
    }
    return this.bubble;
  }

  private syncBubbleContent(bubble: HTMLElement): void {
    const text = this.descriptionText;
    if (this.lastFilledBubble === bubble && this.lastFilledContent === text) return;
    this.lastFilledBubble = bubble;
    this.lastFilledContent = text;
    this.fillBubble(bubble);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.bubble) {
      if (!this.bubble.isConnected) this.append(this.bubble);
      if (!this.bubbleListenersAttached) {
        this.bubble.addEventListener("pointerenter", this.onBubbleEnter);
        this.bubble.addEventListener("pointerleave", this.onBubbleLeave);
        this.bubbleListenersAttached = true;
      }
    }
    this.addEventListener("pointerenter", this.onEnter);
    this.addEventListener("pointerleave", this.onLeave);
    this.addEventListener("focusin", this.onFocusIn);
    this.addEventListener("focusout", this.onFocusOut);
    this.documentListeners.setActive(this.open);
    this.shortcutScope.setActive(this.open && this.enabled);
    if (this.trigger) this.requestUpdate();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener("pointerenter", this.onEnter);
    this.removeEventListener("pointerleave", this.onLeave);
    if (this.bubble && this.bubbleListenersAttached) {
      this.bubble.removeEventListener("pointerenter", this.onBubbleEnter);
      this.bubble.removeEventListener("pointerleave", this.onBubbleLeave);
      this.bubbleListenersAttached = false;
    }
    this.removeEventListener("focusin", this.onFocusIn);
    this.removeEventListener("focusout", this.onFocusOut);
    this.focusedByKeyboard = false;
    this.cleanupPosition?.();
    this.ariaDesc.clear();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.documentListeners.setActive(this.open);
    this.shortcutScope.setActive(this.open && this.enabled);
  }

  protected get enabled() {
    return !this.disabled && this.descriptionText.trim() !== "";
  }

  protected get descriptionText(): string {
    return this.content;
  }

  protected fillBubble(bubble: HTMLElement): void {
    if (!this.content) {
      render(nothing, bubble);
      return;
    }
    const dir = resolveDirection(estimateProseDirection(this.content));
    render(html`<bdi dir=${dir}>${renderIsolatedTechnicalTokens(this.content, dir)}</bdi>`, bubble);
  }

  protected onPlaced(_bubble: HTMLElement, _placement: Parameters<NonNullable<Parameters<typeof autoPosition>[3]>>[0]): void {}

  private isTruncated(): boolean {
    if (!this.onlyWhenTruncated && !this.truncationTarget) return true;
    const target =
      this.truncationTarget ?? (this.onlyWhenTruncated instanceof Element ? this.onlyWhenTruncated : this.trigger);
    if (!target) return false;
    return target.scrollWidth > target.clientWidth || target.scrollHeight > target.clientHeight;
  }

  private onEnter = (e: PointerEvent) => {
    this.hoverIntent.onTriggerEnter(e);
  };

  private onLeave = (e: PointerEvent) => {
    this.hoverIntent.onTriggerLeave(e);
  };

  private onBubbleEnter = () => {
    this.hoverIntent.onSurfaceEnter();
  };

  private onBubbleLeave = (e: PointerEvent) => {
    this.hoverIntent.onSurfaceLeave(e);
  };

  private onFocusIn = (e: FocusEvent) => {
    const target = e.composedPath()[0] as Element;
    if (this.enabled && target?.matches?.(":focus-visible") && this.isTruncated()) {
      this.focusedByKeyboard = true;
      this.hoverIntent.notifyFocusIn();
      this.open = true;
    }
  };

  private onFocusOut = () => {
    this.focusedByKeyboard = false;
    if (!this.hoverIntent.isPointerInside) {
      this.hoverIntent.cancel();
      this.open = false;
    }
  };

  private onKeydown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !this.open || !this.enabled || e.defaultPrevented) return;
    if (!this.shortcutScope.canHandleEscape(e)) return;
    e.preventDefault();
    e.stopPropagation();
    this.focusedByKeyboard = false;
    this.hoverIntent.reset();
    this.documentListeners.setActive(false);
    this.shortcutScope.setActive(false);
    this.open = false;
  };

  private onSlotChange(e: Event) {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    const el = slot.assignedElements()[0] as HTMLElement | undefined;
    if (this.trigger && this.trigger !== el) {
      this.ariaDesc.clear();
    }
    this.trigger = el;
  }

  private isDescriptionRedundant(target: Element): boolean {
    const desc = this.descriptionText.trim();
    return (
      Boolean(this.onlyWhenTruncated || this.truncationTarget) ||
      target.getAttribute("aria-label")?.trim() === desc ||
      target.textContent?.trim() === desc
    );
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const show = this.open && this.enabled;
    const descTarget = this.anchor ?? this.trigger;
    const isAnchorMode = Boolean(this.anchor);
    const descActive = Boolean(
      descTarget && this.enabled && !this.isDescriptionRedundant(descTarget) && (!isAnchorMode || this.open),
    );
    const needsBubbleForDescribedBy =
      descActive &&
      !isAnchorMode &&
      Boolean(descTarget) &&
      !descTarget!.localName.includes("-") &&
      descTarget!.getRootNode() === this.getRootNode();

    const bubble = show || needsBubbleForDescribedBy ? this.ensureBubble() : this.bubble;
    if (bubble && (show || needsBubbleForDescribedBy || bubble.matches(":popover-open"))) {
      this.syncBubbleContent(bubble);
    }

    if (descTarget) {
      this.ariaDesc.sync({
        target: descTarget,
        bubble,
        bubbleId: this.bubbleId,
        text: this.descriptionText,
        active: descActive,
        preferDescribedBy: !isAnchorMode,
      });
    } else {
      this.ariaDesc.clear();
    }

    if (
      changed.has("open") ||
      changed.has("content") ||
      changed.has("disabled") ||
      changed.has("anchor") ||
      changed.has("side")
    ) {
      const anchorEl = this.anchor ?? this.trigger ?? this;
      if (show && bubble && !bubble.matches(":popover-open")) {
        bubble.showPopover?.();
        this.cleanupPosition?.();
        this.cleanupPosition = autoPosition(
          anchorEl,
          bubble,
          () => ({ side: this.side, align: this.align, offset: this.offset }),
          (placement) => this.onPlaced(bubble, placement),
        );
        playExpandIn(bubble);
      } else if (show && bubble && (changed.has("anchor") || changed.has("side"))) {
        this.cleanupPosition?.();
        this.cleanupPosition = autoPosition(
          anchorEl,
          bubble,
          () => ({ side: this.side, align: this.align, offset: this.offset }),
          (placement) => this.onPlaced(bubble, placement),
        );
      } else if (!show && bubble?.matches(":popover-open")) {
        this.cleanupPosition?.();
        bubble.hidePopover?.();
      }
      if (changed.has("open") && changed.get("open") !== undefined) {
        this.dispatchEvent(new CustomEvent("lustrous-toggle", { detail: { open: this.open }, bubbles: false, composed: false }));
      }
    }
  }

  protected override render() {
    return html`<slot @slotchange=${this.onSlotChange}></slot><slot name="bubble"></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-tooltip": LustrousTooltip;
  }
}
