import { css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { prefersReducedMotion } from "../../internal/motion.js";
import { LustrousScrollFocusController, scrollFocusRingCss } from "../../internal/scroll-focus.js";
import { toCss } from "../../internal/style-gen.js";
import "../../theme/events.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousModal } from "../lustrous-modal/lustrous-modal.js";
import { reconnectProseScopes } from "../../internal/prose-scope.js";
import "../lustrous-scrollable-box/lustrous-scrollable-box.js";
import type { LustrousScrollableBox, LustrousScrollableBoxScrim } from "../lustrous-scrollable-box/lustrous-scrollable-box.js";

/** Initial peek fraction of viewport height when content exceeds half the viewport. */
const PEEK_FRACTION = 0.5;
/** Drag distance in pixels past which a vertical drag snaps or dismisses the sheet. */
const SWIPE_THRESHOLD = 80;
/** Vertical pointer movement in pixels past which a handle press is treated as a drag rather than a click. */
const DRAG_CLICK_THRESHOLD = 4;

/**
 * `<lustrous-bottom-sheet>` — Mobile-first modal sheet rising from the bottom edge.
 *
 * Extends `<lustrous-modal>` (native `<dialog>.showModal()`, top-layer scrim, focus
 * containment, background scroll lock, layered Escape coordination, enter/exit transitions,
 * and focus restoration) and adds snap points (`0.5` peek and `1` full height) plus pointer
 * drag-to-expand and swipe-to-close on the grab handle.
 *
 * @slot - Sheet body content.
 * @slot header - Optional fixed header rendered above the scrollable body.
 * @slot footer - Optional fixed footer rendered below the scrollable body.
 * @slot trigger - Optional trigger element that opens the sheet on click.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "swipe" | "escape" | "scrim" }>` (cancelable).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>` after opening or closing.
 * @fires lustrous-open-change-complete - `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
 * @csspart dialog - The native `<dialog>`.
 * @csspart viewport - The bottom-aligned viewport wrapper.
 * @csspart sheet - The sheet surface.
 * @csspart handle - The accessible drag/toggle handle button.
 * @csspart header - Optional fixed header slot wrapper.
 * @csspart body - The scrollable content container (`<lustrous-scrollable-box>` when `scrollable`, otherwise `<div>`).
 * @csspart footer - Optional fixed footer slot wrapper.
 */
@customElement("lustrous-bottom-sheet")
export class LustrousBottomSheet extends LustrousModal {
  static override styles = [
    ...[LustrousModal.styles].flat(),
    css`
      dialog {
        overflow: clip;
      }
      .viewport {
        align-items: flex-end;
        padding: 0;
      }
      dialog[open] .viewport,
      dialog[data-ending-style] .viewport,
      :host([full-screen]) dialog[open] .viewport,
      :host([full-screen]) dialog[data-ending-style] .viewport {
        animation: none;
      }
      .sheet {
        pointer-events: auto;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        width: 100%;
        max-width: 640px;
        max-height: calc(100dvh - 72px);
        padding-bottom: env(safe-area-inset-bottom, 16px);
        border-radius: var(--lustrous-radius-2xl) var(--lustrous-radius-2xl) 0 0;
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        box-shadow: var(--lustrous-elevation-level2);
        transform: translateY(var(--_lustrous-sheet-y, 0px));
        transition: transform var(--lustrous-duration-medium300) var(--lustrous-easing-standard);
        will-change: transform;
      }
      dialog[open] .sheet.entering {
        animation: lustrous-sheet-up var(--lustrous-duration-medium300) var(--lustrous-easing-standard);
      }
      dialog[data-ending-style] .sheet {
        transform: translateY(100%);
        transition: transform var(--lustrous-duration-medium300) var(--lustrous-easing-standard-neutral);
        pointer-events: none;
      }
      .sheet.dragging {
        transition: none;
      }
      /* Leave resting vertical overflow visible so upward-opening footer popups
         are not clipped on short sheets; .content clips the scrollable body. */
      .sheet-scroll {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        overscroll-behavior-y: contain;
      }
      .content {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        overflow: hidden;
        overscroll-behavior-y: contain;
      }
      .handle {
        appearance: none;
        box-sizing: border-box;
        margin: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        width: 100%;
        min-height: 24px;
        display: flex;
        flex-shrink: 0;
        justify-content: center;
        align-items: center;
        padding: var(--lustrous-space-m) 0 var(--lustrous-space-s);
        border-radius: var(--lustrous-radius-2xl) var(--lustrous-radius-2xl) 0 0;
        touch-action: none;
        cursor: grab;
        outline: none;
      }
      .handle:focus-visible {
        outline: var(--lustrous-focus-ring-width) solid var(--lustrous-focus-ring-color);
        outline-offset: var(--lustrous-focus-ring-inset-offset);
      }
      .handle span {
        width: 36px;
        height: 4px;
        border-radius: var(--lustrous-radius-full);
        background-color: var(--lustrous-color-on-surface-variant);
      }
      .header,
      .footer {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        width: 100%;
        padding: 0 var(--lustrous-space-l);
      }
      .header {
        padding-bottom: var(--lustrous-space-s);
      }
      .footer {
        padding-top: var(--lustrous-space-m);
        padding-bottom: var(--lustrous-space-l);
      }
      .header[hidden],
      .footer[hidden] {
        display: none;
      }
      .body {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        overscroll-behavior-y: contain;
      }
      .body-custom {
        position: relative;
        overflow: hidden;
        padding: 0 var(--lustrous-space-l) var(--lustrous-space-l);
      }
      @media (max-height: 480px) {
        .sheet {
          max-height: calc(100dvh - 8px);
        }
      }
      @media (max-height: 400px) {
        .sheet-scroll.short-scroll {
          overflow-y: auto;
        }
        .content.short-scroll,
        .body.short-scroll {
          flex-shrink: 0;
        }
      }
      @keyframes lustrous-sheet-up {
        from {
          transform: translateY(100%);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .sheet,
        dialog[data-ending-style] .sheet {
          transition: none;
        }
        dialog[open] .sheet.entering {
          animation: none;
        }
      }
      @media (forced-colors: active) {
        .sheet {
          border: 1px solid CanvasText;
          border-bottom: 0;
        }
        .handle:focus-visible {
          outline-color: Highlight;
        }
        .handle span {
          background-color: ButtonText;
        }
      }
    `,
    toCss(scrollFocusRingCss(".sheet-scroll")),
  ];

  /** Whether the sheet is expanded to its full content height instead of peeking at 50%. */
  @property({ type: Boolean, reflect: true }) expanded = false;

  /**
   * Snap point used when opening: `0.5` peeks at half the viewport height for tall content,
   * while `1` opens fully expanded.
   * @default 0.5
   */
  @property({ type: Number, reflect: true, attribute: "default-snap-point" }) defaultSnapPoint: 0.5 | 1 = 0.5;

  /** Wraps default slot body content in `<lustrous-scrollable-box>`. Set `scrollable="false"` to manage scrolling manually. @default true */
  @property({
    reflect: true,
    converter: { fromAttribute: (v: string | null) => v !== "false", toAttribute: (v: boolean) => (v ? null : "false") },
  })
  scrollable = true;

  /** Edge scrim fade applied to `<lustrous-scrollable-box>` when `scrollable` is true. @default "both" */
  @property({ reflect: true, attribute: "body-scrim" }) bodyScrim: LustrousScrollableBoxScrim | "true" | "false" =
    "both";

  /** Accessible label for the handle toggle button when collapsed (defaults to `getLustrousLabels().expandSheet`). */
  @property({ attribute: "expand-label" }) expandLabel = "";

  /** Accessible label for the handle toggle button when expanded (defaults to `getLustrousLabels().collapseSheet`). */
  @property({ attribute: "collapse-label" }) collapseLabel = "";

  @query(".sheet") private sheet!: HTMLElement;
  @query(".sheet-scroll") private sheetScrollEl?: HTMLDivElement;
  @state() private entering = false;
  @state() private dragging = false;
  @state() private hasHeader = false;
  @state() private hasFooter = false;
  private dragStartY = 0;
  private dragBaseY = 0;
  private dragDy = 0;
  private didDrag = false;
  private suppressNextClick = false;
  private suppressClickTimer?: ReturnType<typeof setTimeout>;
  private ro?: ResizeObserver;
  private enterTimer?: ReturnType<typeof setTimeout>;
  private readonly scrollFocus = new LustrousScrollFocusController(this, {
    active: () => this.open,
    targets: {
      sheetScroll: () => this.sheetScrollEl,
    },
  });

  constructor() {
    super();
    if (!this.label) this.label = "Bottom sheet";
  }

  protected override getEnterDurationMs(): number {
    return prefersReducedMotion() ? 0 : 300;
  }

  protected override getExitDurationMs(): number {
    return prefersReducedMotion() ? 0 : 300;
  }

  protected override onCloseComplete(): void {
    super.onCloseComplete();
    if (!this.open) {
      this.expanded = this.defaultSnapPoint === 1;
    }
  }

  private clearEnterTimer(): void {
    if (this.enterTimer !== undefined) {
      clearTimeout(this.enterTimer);
      this.enterTimer = undefined;
    }
  }

  private clearSuppressClickTimer(): void {
    if (this.suppressClickTimer !== undefined) {
      clearTimeout(this.suppressClickTimer);
      this.suppressClickTimer = undefined;
    }
  }

  private onHeaderSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    const assigned = slot.assignedElements({ flatten: true });
    this.hasHeader = assigned.length > 0;
    reconnectProseScopes(assigned);
    this.scrollFocus.scheduleMeasure();
  };

  private onFooterSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    const assigned = slot.assignedElements({ flatten: true });
    this.hasFooter = assigned.length > 0;
    reconnectProseScopes(assigned);
    this.scrollFocus.scheduleMeasure();
  };

  private onSheetDefaultSlotChange = (e: Event): void => {
    this.onDefaultSlotChange(e);
    this.scrollFocus.scheduleMeasure();
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.hasHeader = Boolean(this.querySelector?.(":scope > [slot=header]"));
    this.hasFooter = Boolean(this.querySelector?.(":scope > [slot=footer]"));
  }

  override disconnectedCallback(): void {
    this.clearEnterTimer();
    this.clearSuppressClickTimer();
    this.entering = false;
    this.dragging = false;
    this.didDrag = false;
    this.suppressNextClick = false;
    if (!this.open && this.exiting) {
      this.expanded = this.defaultSnapPoint === 1;
    }
    super.disconnectedCallback();
    this.ro?.disconnect();
  }

  private peekOffset(): number {
    const h = this.sheet?.offsetHeight ?? 0;
    return Math.max(0, h - window.innerHeight * PEEK_FRACTION);
  }

  private restingY(): number {
    return this.expanded ? 0 : this.peekOffset();
  }

  private applyY(y: number): void {
    this.sheet?.style.setProperty("--_lustrous-sheet-y", `${Math.max(0, y)}px`);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("open") && this.open) {
      this.entering = true;
      if (this.defaultSnapPoint === 1) this.expanded = true;
      if (typeof this.querySelector === "function") {
        this.hasHeader = Boolean(this.querySelector(":scope > [slot=header]"));
        this.hasFooter = Boolean(this.querySelector(":scope > [slot=footer]"));
      }
    }
    // Each open resets to its default snap point in onCloseComplete() once the exit finishes.
    if (changed.has("open") && !this.open && changed.get("open")) {
      this.entering = false;
      this.dragging = false;
      this.didDrag = false;
      this.suppressNextClick = false;
      this.clearSuppressClickTimer();
    }
  }

  protected override updated(changed: PropertyValues): void {
    const opening = changed.has("open") && this.open;
    if (opening) {
      const sb = this.renderRoot.querySelector<LustrousScrollableBox>("lustrous-scrollable-box");
      if (sb && !sb.hasUpdated) (sb as LustrousScrollableBox & { performUpdate(): void }).performUpdate();
    }
    super.updated(changed);
    if (opening) {
      this.clearEnterTimer();
      this.ro ??= new ResizeObserver(() => {
        if (!this.dragging) this.applyY(this.restingY());
      });
      this.ro.observe(this.sheet);
      this.applyY(this.restingY());
      this.scrollFocus.scheduleMeasure();
      this.enterTimer = setTimeout(() => {
        this.enterTimer = undefined;
        this.entering = false;
      }, 320);
    }
    if (changed.has("expanded") && this.open && !opening) {
      this.applyY(this.restingY());
    }
    if (changed.has("open") && !this.open) {
      this.clearEnterTimer();
      this.ro?.disconnect();
    }
  }

  private onClickHandle(): void {
    if (this.suppressNextClick) {
      this.suppressNextClick = false;
      this.clearSuppressClickTimer();
      return;
    }
    if (!this.open || this.exiting) return;
    this.expanded = !this.expanded;
  }

  private onPointerDownHandle(e: PointerEvent): void {
    if (e.button !== 0 || !this.open || this.exiting) return;
    this.dragging = true;
    this.dragStartY = e.clientY;
    this.dragBaseY = this.restingY();
    this.dragDy = 0;
    this.didDrag = false;
    this.suppressNextClick = false;
    this.clearSuppressClickTimer();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer events may not have an active pointer */
    }
  }

  private onPointerMoveHandle(e: PointerEvent): void {
    if (!this.dragging) return;
    this.dragDy = e.clientY - this.dragStartY;
    if (Math.abs(this.dragDy) >= DRAG_CLICK_THRESHOLD) {
      this.didDrag = true;
    }
    this.applyY(this.dragBaseY + this.dragDy);
  }

  private onPointerUpHandle(e: PointerEvent): void {
    if (!this.dragging) return;
    this.dragging = false;
    const dragged = this.didDrag;
    this.didDrag = false;
    if (e.type === "pointerup" && dragged) {
      this.suppressNextClick = true;
      this.clearSuppressClickTimer();
      this.suppressClickTimer = setTimeout(() => {
        this.suppressClickTimer = undefined;
        this.suppressNextClick = false;
      }, 0);
    }
    const dy = this.dragDy;
    if (dy < -SWIPE_THRESHOLD / 2) {
      this.expanded = true;
    } else if (dy > SWIPE_THRESHOLD) {
      if (this.expanded && this.peekOffset() > 0) {
        this.expanded = false;
      } else {
        this.swipeClose();
        return;
      }
    }
    this.applyY(this.restingY());
  }

  private swipeClose(): void {
    if (!this.open || this.exiting) return;
    const ev = new CustomEvent("lustrous-close-request", {
      detail: { reason: "swipe" },
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    if (this.dispatchEvent(ev)) this.open = false;
    else this.applyY(this.restingY());
  }

  protected override render() {
    const cls = [
      "sheet",
      this.expanded ? "expanded" : "",
      this.entering ? "entering" : "",
      this.dragging ? "dragging" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const shortScroll = this.scrollable && this.expanded ? "short-scroll" : "";
    const labels = getLustrousLabels();
    const handleLabel = this.expanded
      ? this.collapseLabel || labels.collapseSheet
      : this.expandLabel || labels.expandSheet;
    return html`<slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
      <dialog
        part="dialog"
        role=${this.dialogRole}
        tabindex="-1"
        aria-modal=${this.open ? "true" : nothing}
        data-lustrous-shortcut-scope=""
        data-lustrous-prose-direction-reset=""
        aria-label=${this.label || nothing}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
        @pointerdown=${this.onPointerDown}
        @click=${this.onClick}
      >
        ${this.isSurfaceMounted
          ? html`<div part="viewport" class="viewport">
              <div part="sheet" class=${cls}>
                <button
                  type="button"
                  part="handle"
                  class="handle"
                  aria-expanded=${String(this.expanded)}
                  aria-label=${handleLabel}
                  @click=${this.onClickHandle}
                  @pointerdown=${this.onPointerDownHandle}
                  @pointermove=${this.onPointerMoveHandle}
                  @pointerup=${this.onPointerUpHandle}
                  @pointercancel=${this.onPointerUpHandle}
                >
                  <span aria-hidden="true"></span>
                </button>
                <div class="sheet-scroll ${shortScroll}" tabindex=${this.scrollFocus.tabIndex("sheetScroll")}>
                  <div part="header" class="header" ?hidden=${!this.hasHeader}>
                    <slot name="header" @slotchange=${this.onHeaderSlotChange}></slot>
                  </div>
                  <div class="content ${shortScroll}">
                    ${this.scrollable
                      ? html`<lustrous-scrollable-box
                          part="body"
                          class="body ${shortScroll}"
                          ?data-scroll-inactive=${!this.open}
                          scrim=${this.bodyScrim}
                          overflow-y="auto"
                          overflow-x="hidden"
                          padding-inline="l"
                          padding-bottom=${this.hasFooter ? "none" : "l"}
                          ><slot @slotchange=${this.onSheetDefaultSlotChange}></slot
                        ></lustrous-scrollable-box>`
                      : html`<div part="body" class="body body-custom">
                          <slot @slotchange=${this.onSheetDefaultSlotChange}></slot>
                        </div>`}
                  </div>
                  <div part="footer" class="footer" ?hidden=${!this.hasFooter}>
                    <slot name="footer" @slotchange=${this.onFooterSlotChange}></slot>
                  </div>
                </div>
              </div>
            </div>`
          : nothing}
      </dialog>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-bottom-sheet": LustrousBottomSheet;
  }
}
