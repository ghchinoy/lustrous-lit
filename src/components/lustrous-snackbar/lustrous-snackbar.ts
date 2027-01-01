import { css, html, nothing, unsafeCSS } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { lustrousSrOnly } from "../../internal/a11y.js";
import { registerSnackbar, unregisterSnackbar } from "../../internal/snackbar-registry.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousType } from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";
import "../lustrous-button/lustrous-button.js";
import { checkCircle } from "../../icons/checkCircle.js";
import { close } from "../../icons/close.js";
import { error } from "../../icons/error.js";
import { warning } from "../../icons/warning.js";
import { registerCoreLustrousIcons, renderIcon, type LustrousIconName } from "../../icons/runtime.js";
import "../lustrous-icon-button/lustrous-icon-button.js";

registerCoreLustrousIcons({ checkCircle, close, error, warning });

export type LustrousSnackbarPosition = "bottom-start" | "bottom-end" | "top-start" | "top-end";
export type LustrousSnackVariant = "default" | "positive" | "warning" | "error";

/** Optional leading decorative thumbnail rendered inside a snack notification. */
export interface LustrousSnackThumbnail {
  readonly src: string;
}

export interface LustrousSnackOptions {
  /** Semantic tone: `default`, `positive`, `warning` (polite), or `error` (assertive). @default "default" */
  variant?: LustrousSnackVariant;
  /** Optional action button; clicking it runs `onClick` and dismisses the notification. */
  action?: { label: string; onClick?: () => void; disabled?: boolean };
  /** Auto-dismiss delay in ms; `0` keeps it open until dismissed. Default: `0` when `action` is set, otherwise 4000 (6000 for `warning` / `error`). */
  duration?: number;
  /** Custom id used to update or dismiss a specific notification. */
  id?: string;
  /** Show a close button. Defaults to `true` for persistent notifications (`duration: 0`) or notifications with an `action`. */
  dismissible?: boolean;
  /** Optional 40×40 decorative leading thumbnail; hidden cleanly if loading fails. */
  thumbnail?: LustrousSnackThumbnail;
}

export type LustrousSnackDismissReason = "timeout" | "action" | "close" | "api";
export type LustrousSnackDismissEvent = CustomEvent<{ id: string; reason: LustrousSnackDismissReason }>;

interface SnackItem {
  id: string;
  message: string;
  variant: LustrousSnackVariant;
  action?: LustrousSnackOptions["action"];
  thumbnail?: LustrousSnackThumbnail;
  failedThumbnailSrc?: string;
  dismissible: boolean;
  duration: number;
  remaining: number;
  startedAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

const VARIANT_ICON: Partial<Record<LustrousSnackVariant, LustrousIconName>> = {
  positive: "checkCircle",
  warning: "warning",
  error: "error",
};

let uid = 0;

/**
 * `<lustrous-snackbar>` — Top-layer toast notification viewport rendered with `popover="manual"`.
 *
 * Place one instance per application (or call `showSnack()` to create one automatically on `document.body`).
 * Messages are announced via persistent live regions (`polite` for `default`, `positive`, and `warning`;
 * `assertive` for `error`). Notifications with an `action` default to persistent (`duration: 0`) and
 * dismissible; auto-dismiss timers pause while hovered or focused (WCAG 2.2.1).
 *
 * @fires lustrous-snack-dismiss - `CustomEvent<{ id: string; reason: "timeout" | "action" | "close" | "api" }>` when a notification is removed.
 * @csspart viewport - The fixed top-layer container.
 * @csspart snack - Individual toast surface.
 * @csspart thumbnail - Optional 40×40 leading decorative thumbnail image.
 * @cssprop --lustrous-snackbar-top-offset - Top viewport offset for top-anchored stacks (default `0px`).
 * @cssprop --lustrous-snackbar-bottom-offset - Bottom viewport offset for bottom-anchored stacks (default `0px`).
 */
@customElement("lustrous-snackbar")
export class LustrousSnackbar extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousSrOnly,
    css`
      :host {
        display: contents;
      }
      .viewport {
        position: fixed;
        inset: auto;
        margin: 0;
        border: 0;
        background: none;
        overflow: visible;
        display: flex;
        flex-direction: column-reverse;
        gap: var(--lustrous-space-s);
        width: auto;
        max-width: 100%;
        padding: var(--lustrous-space-l);
        bottom: var(--_lustrous-snackbar-offset, var(--lustrous-snackbar-bottom-offset));
        inset-inline-start: 0;
        pointer-events: none;
        z-index: var(--lustrous-z-snackbar);
      }
      .viewport:not(:popover-open) {
        display: none;
      }
      :host([position^="top"]) .viewport {
        top: var(--_lustrous-snackbar-offset, var(--lustrous-snackbar-top-offset));
        bottom: auto;
        flex-direction: column;
      }
      :host([position$="end"]) .viewport {
        inset-inline-start: auto;
        inset-inline-end: 0;
        align-items: flex-end;
      }
      .snack {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--lustrous-space-m);
        width: auto;
        min-width: min(344px, calc(100vw - 32px));
        max-width: min(520px, calc(100vw - 32px));
        min-height: 56px;
        padding-block: var(--lustrous-space-m);
        padding-inline: var(--lustrous-space-2xl) var(--lustrous-space-l);
        border-radius: var(--lustrous-radius-l);
        background-color: var(--lustrous-color-surface-bright);
        color: var(--lustrous-color-on-surface);
        box-shadow: var(--lustrous-elevation-level1);
        pointer-events: auto;
        animation: lustrous-snack-in 200ms cubic-bezier(0, 0, 0.2, 1) both;
      }
      .snack.has-icon {
        padding-inline-start: var(--lustrous-space-l);
      }
      .snack.has-thumbnail {
        padding-inline-start: var(--lustrous-space-m);
      }
      .snack[data-variant="positive"] {
        background-color: var(--lustrous-color-positive-container);
        color: var(--lustrous-color-on-positive-container);
      }
      .snack[data-variant="warning"] {
        background-color: var(--lustrous-color-warning-container);
        color: var(--lustrous-color-on-warning-container);
      }
      .snack[data-variant="error"] {
        background-color: var(--lustrous-color-error-container);
        color: var(--lustrous-color-on-error-container);
      }
      .lead {
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-m);
        flex: 1 1 auto;
        min-width: 0;
      }
      .thumbnail {
        display: block;
        width: 40px;
        height: 40px;
        flex-shrink: 0;
        border-radius: var(--lustrous-radius-s);
        object-fit: cover;
      }
      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .message {
        flex: 1 1 auto;
        min-width: 0;
        ${lustrousType("body-medium")}
      }
      .actions {
        display: flex;
        align-items: center;
        gap: var(--lustrous-space-s);
        flex-shrink: 0;
      }
      .sr-only.sr-only {
        position: fixed;
      }
      @keyframes lustrous-snack-in {
        from {
          opacity: 0;
          transform: translateY(8px) scale(0.98);
        }
      }
      @media ${unsafeCSS(breakpoints.mobile)} {
        .viewport,
        .snack {
          width: 100%;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .snack {
          animation: none;
        }
      }
      @media (forced-colors: active) {
        .snack {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  /** Corner placement of the notification stack. @default "bottom-start" */
  @property({ reflect: true }) position: LustrousSnackbarPosition = "bottom-start";
  /**
   * Maximum visible notifications at once; older entries are dropped.
   * Set `max="1"` for single-toast replacement behavior where each new notification replaces the active one.
   * @default 3
   */
  @property({ type: Number }) max = 3;
  /** Accessible name of the notifications region (defaults to `getLustrousLabels().notifications`). */
  @property() label = "";
  /** Accessible label for each close button (defaults to `getLustrousLabels().close`). */
  @property({ attribute: "close-label" }) closeLabel = "";
  /** Optional viewport edge offset (e.g. `64` or `"4rem"`) applied via CSSOM for bottom/top chrome clearance. */
  @property() offset?: string | number;

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    super.updated(changed);
    if (changed.has("offset") && this.style) {
      const raw = this.offset === undefined || this.offset === null ? "" : String(this.offset).trim();
      if (!raw) {
        this.style.removeProperty("--_lustrous-snackbar-offset");
      } else {
        const cssVal = /^\d+(?:\.\d+)?$/.test(raw) ? `${raw}px` : raw;
        this.style.setProperty("--_lustrous-snackbar-offset", cssVal);
      }
    }
  }

  @state() private snacks: SnackItem[] = [];
  @state() private politeText = "";
  @state() private assertiveText = "";
  @query(".viewport") private viewport!: HTMLElement;
  private pendingRaise = false;

  /** Shows a toast notification and returns its id. */
  show(message: string, options: LustrousSnackOptions = {}): string {
    const variant = options.variant ?? "default";
    const hasAction = Boolean(options.action);
    const duration =
      options.duration ?? (hasAction ? 0 : variant === "error" || variant === "warning" ? 6000 : 4000);
    const id = options.id ?? `lustrous-snack-${++uid}`;
    const dismissible = options.dismissible ?? (duration === 0 || hasAction);
    const snack: SnackItem = {
      id,
      message,
      variant,
      action: options.action,
      thumbnail: options.thumbnail,
      dismissible,
      duration,
      remaining: duration,
      startedAt: 0,
    };
    for (const s of this.snacks) {
      if (s.id === id) clearTimeout(s.timer);
    }
    const rest = this.snacks.filter((s) => s.id !== id);
    while (rest.length >= Math.max(1, this.max)) {
      const dropped = rest.shift()!;
      clearTimeout(dropped.timer);
    }
    this.snacks = [...rest, snack];
    this.startTimer(snack);
    this.announce(message, variant);
    void this.updateComplete.then(() => this.raise());
    return id;
  }

  private announce(message: string, variant: LustrousSnackVariant) {
    const key = variant === "error" ? "assertiveText" : "politeText";
    this[key] = "";
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        this[key] = message;
      });
    } else {
      this[key] = message;
    }
  }

  /** Dismisses a notification by id, or all notifications when `id` is omitted. */
  dismiss(id?: string): void {
    for (const s of [...this.snacks]) {
      if (id === undefined || s.id === id) this.removeSnack(s.id, "api");
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    registerSnackbar(this);
  }

  override disconnectedCallback(): void {
    unregisterSnackbar(this);
    super.disconnectedCallback();
    this.pendingRaise = false;
    for (const s of this.snacks) clearTimeout(s.timer);
  }

  private viewportHasFocus(v: HTMLElement): boolean {
    return v.matches(":focus-within") || v.contains(this.shadowRoot?.activeElement ?? null);
  }

  private raise() {
    const v = this.viewport;
    if (!v?.showPopover) return;
    if (!this.snacks.length) {
      this.pendingRaise = false;
      if (v.matches(":popover-open")) v.hidePopover();
      return;
    }
    if (v.matches(":popover-open")) {
      if (this.viewportHasFocus(v)) {
        this.pendingRaise = true;
        return;
      }
      v.hidePopover();
    }
    this.pendingRaise = false;
    v.showPopover();
  }

  private handleViewportFocusOut = () => {
    if (!this.pendingRaise) return;
    const check = () => {
      if (!this.pendingRaise || !this.isConnected) return;
      const v = this.viewport;
      if (!v || this.viewportHasFocus(v)) return;
      this.pendingRaise = false;
      this.raise();
    };
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(check);
    } else {
      check();
    }
  };

  private startTimer(s: SnackItem) {
    clearTimeout(s.timer);
    if (!s.duration) return;
    s.startedAt = performance.now();
    s.timer = setTimeout(() => this.removeSnack(s.id, "timeout"), s.remaining);
  }

  private pause(s: SnackItem) {
    if (!s.duration || s.timer === undefined) return;
    clearTimeout(s.timer);
    s.timer = undefined;
    s.remaining = Math.max(0, s.remaining - (performance.now() - s.startedAt));
  }

  private resume(s: SnackItem, el: HTMLElement) {
    if (!s.duration || s.timer !== undefined) return;
    if (el.matches(":hover") || el.matches(":focus-within")) return;
    this.startTimer(s);
  }

  private removeSnack(id: string, reason: LustrousSnackDismissReason) {
    const s = this.snacks.find((x) => x.id === id);
    if (!s) return;
    clearTimeout(s.timer);
    this.snacks = this.snacks.filter((x) => x.id !== id);
    this.dispatchEvent(
      new CustomEvent("lustrous-snack-dismiss", {
        detail: { id, reason },
        bubbles: false,
        composed: false,
      }),
    );
    void this.updateComplete.then(() => this.raise());
  }

  private markThumbnailFailed(id: string, src: string): void {
    this.snacks = this.snacks.map((s) =>
      s.id === id && s.failedThumbnailSrc !== src ? { ...s, failedThumbnailSrc: src } : s,
    );
  }

  protected override render() {
    const labels = getLustrousLabels();
    return html`<div class="sr-only" role="status" aria-live="polite" aria-atomic="true">${this.politeText}</div>
      <div class="sr-only" role="alert" aria-live="assertive" aria-atomic="true">${this.assertiveText}</div>
      <div
        part="viewport"
        class="viewport"
        popover="manual"
        role="region"
        aria-label=${this.label || labels.notifications}
        data-lustrous-snackbar-viewport=""
        data-position=${this.position}
        @focusout=${this.handleViewportFocusOut}
      >
        ${repeat(
          this.snacks,
          (s) => s.id,
          (s) => {
            const icon = VARIANT_ICON[s.variant];
            const thumbnailSrc = s.thumbnail?.src?.trim() || "";
            const showThumbnail = thumbnailSrc.length > 0 && s.failedThumbnailSrc !== thumbnailSrc;
            const buttonVariant = s.variant === "default" ? "tonal" : "bright";
            return html`<div
              part="snack"
              class="snack ${icon ? "has-icon" : ""} ${showThumbnail ? "has-thumbnail" : ""}"
              data-id=${s.id}
              data-variant=${s.variant}
              @pointerenter=${() => this.pause(s)}
              @pointerleave=${(e: PointerEvent) => this.resume(s, e.currentTarget as HTMLElement)}
              @focusin=${() => this.pause(s)}
              @focusout=${(e: FocusEvent) => {
                const el = e.currentTarget as HTMLElement;
                requestAnimationFrame(() => this.resume(s, el));
              }}
            >
              <div class="lead">
                ${showThumbnail
                  ? html`<img
                      part="thumbnail"
                      class="thumbnail"
                      src=${thumbnailSrc}
                      alt=""
                      aria-hidden="true"
                      width="40"
                      height="40"
                      referrerpolicy="no-referrer"
                      @error=${() => this.markThumbnailFailed(s.id, thumbnailSrc)}
                    />`
                  : nothing}
                ${icon ? html`<span class="icon">${renderIcon(icon, "s")}</span>` : nothing}
                <div class="message">${s.message}</div>
              </div>
              ${s.action || s.dismissible
                ? html`<div class="actions">
                    ${s.action
                      ? html`<lustrous-button
                          size="s"
                          variant=${buttonVariant}
                          ?disabled=${s.action.disabled}
                          @click=${() => {
                            s.action?.onClick?.();
                            this.removeSnack(s.id, "action");
                          }}
                          >${s.action.label}</lustrous-button
                        >`
                      : nothing}
                    ${s.dismissible
                      ? html`<lustrous-icon-button
                          size="s"
                          variant=${buttonVariant}
                          icon="close"
                          aria-label=${this.closeLabel || labels.close}
                          @click=${() => this.removeSnack(s.id, "close")}
                        ></lustrous-icon-button>`
                      : nothing}
                  </div>`
                : nothing}
            </div>`;
          },
        )}
      </div>`;
  }
}

/** Returns the first `<lustrous-snackbar>` in the document, appending one to `<body>` if needed. */
export function getSnackbar(): LustrousSnackbar {
  let el = document.querySelector("lustrous-snackbar");
  if (!el) {
    el = document.createElement("lustrous-snackbar");
    document.body.append(el);
  }
  return el;
}

/** Displays a toast notification in the document's `<lustrous-snackbar>`. Returns the notification id. */
export function showSnack(message: string, options?: LustrousSnackOptions): string {
  return getSnackbar().show(message, options);
}

/** Dismisses a notification by id, or clears all notifications when `id` is omitted. */
export function dismissSnack(id?: string): void {
  document.querySelector("lustrous-snackbar")?.dismiss(id);
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-snackbar": LustrousSnackbar;
  }
  interface HTMLElementEventMap {
    "lustrous-snack-dismiss": LustrousSnackDismissEvent;
  }
}
