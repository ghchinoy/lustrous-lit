import { css, html, isServer, nothing, unsafeCSS, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { lustrousSrOnly, VISUALLY_HIDDEN } from "../../internal/a11y.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase } from "../../theme/theme.js";

const LIVE_REGION_DELAY_MS = 100;

/** Optional ARIA role applied to the inner live-region span. */
export type LustrousLiveRegionRole = "status" | "";

interface AnnouncedState {
  readonly message: string;
  readonly key: string;
}

interface ScheduledDeps {
  readonly message: string;
  readonly key: string;
  readonly clearAfterMs: number | undefined;
}

/**
 * `<lustrous-live-region>` — Always-mounted visually hidden polite live region for
 * screen-reader announcements.
 *
 * Renders empty first and commits non-empty text after a short (`100ms`) delay so
 * VoiceOver and other assistive technologies register the region before content
 * mutates (and do not drop updates issued in the same frame as focus changes).
 * Empty messages clear synchronously, and changing `announcement-key` forces an
 * empty-commit gap so identical consecutive messages re-announce.
 *
 * @fires lustrous-clear - `CustomEvent<void>` fired when `clear-after-ms` automatically clears the announcement so callers can clear their own message state in lockstep.
 * @csspart region - The visually hidden `aria-live="polite"` `<span>` element.
 */
@customElement("lustrous-live-region")
export class LustrousLiveRegion extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousSrOnly,
    css`
      :host {
        ${unsafeCSS(VISUALLY_HIDDEN)}
      }
    `,
  ];

  /** Text to announce. Empty or whitespace-only clears the live region immediately. */
  @property() message = "";

  /**
   * Optional key identifying a distinct announcement occurrence. Changing this key
   * forces an empty-commit gap before re-announcing even when `message` is identical.
   */
  @property({ attribute: "announcement-key" }) announcementKey = "";

  /**
   * Optional duration in milliseconds after announcing before the live region clears
   * and fires `lustrous-clear`, so browsing screen-reader users do not later read stale text.
   */
  @property({ type: Number, attribute: "clear-after-ms" }) clearAfterMs?: number;

  /**
   * Optional ARIA role (`"status"` for status indicators such as progress or thinking state).
   * Named `region-role` / `regionRole` to avoid shadowing `HTMLElement.role`.
   * @default ""
   */
  @property({ reflect: true, attribute: "region-role" }) regionRole: LustrousLiveRegionRole = "";

  @state() private announced: AnnouncedState | null = null;

  private announceTimer?: number;
  private clearTimer?: number;
  private lastScheduled?: ScheduledDeps;

  private get normalizedMessage(): string {
    return typeof this.message === "string" ? this.message.trim() : "";
  }

  private get normalizedKey(): string {
    return this.announcementKey === undefined || this.announcementKey === null ? "" : String(this.announcementKey);
  }

  private get normalizedClearAfterMs(): number | undefined {
    return typeof this.clearAfterMs === "number" && Number.isFinite(this.clearAfterMs) && this.clearAfterMs > 0
      ? this.clearAfterMs
      : undefined;
  }

  private clearTimers(): void {
    if (this.announceTimer !== undefined) {
      window.clearTimeout(this.announceTimer);
      this.announceTimer = undefined;
    }
    if (this.clearTimer !== undefined) {
      window.clearTimeout(this.clearTimer);
      this.clearTimer = undefined;
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!isServer && this.hasUpdated && this.lastScheduled === undefined && this.normalizedMessage) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    if (!isServer) {
      this.clearTimers();
    }
    this.announced = null;
    this.lastScheduled = undefined;
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const normalized = this.normalizedMessage;
    const key = this.normalizedKey;
    if (this.announced !== null && (this.announced.message !== normalized || this.announced.key !== key)) {
      this.announced = null;
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (isServer || !this.isConnected) return;

    const normalized = this.normalizedMessage;
    const key = this.normalizedKey;
    const clearAfterMs = this.normalizedClearAfterMs;
    const prev = this.lastScheduled;

    if (
      prev !== undefined &&
      prev.message === normalized &&
      prev.key === key &&
      prev.clearAfterMs === clearAfterMs
    ) {
      return;
    }

    this.clearTimers();
    this.lastScheduled = { message: normalized, key, clearAfterMs };

    if (!normalized) {
      return;
    }

    this.announceTimer = window.setTimeout(() => {
      this.announceTimer = undefined;
      if (!this.isConnected) return;
      this.announced = { message: normalized, key };
      if (clearAfterMs !== undefined) {
        this.clearTimer = window.setTimeout(() => {
          this.clearTimer = undefined;
          if (!this.isConnected) return;
          this.announced = null;
          this.dispatchEvent(
            new CustomEvent<void>("lustrous-clear", {
              bubbles: false,
              composed: false,
            }),
          );
        }, clearAfterMs);
      }
    }, LIVE_REGION_DELAY_MS);
  }

  protected override render() {
    const normalized = this.normalizedMessage;
    const key = this.normalizedKey;
    const renderedText =
      normalized && this.announced !== null && this.announced.message === normalized && this.announced.key === key
        ? this.announced.message
        : "";

    return html`<span
      part="region"
      class="sr-only"
      aria-live="polite"
      aria-atomic="true"
      role=${this.regionRole === "status" ? "status" : nothing}
      >${renderedText}</span
    >`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-live-region": LustrousLiveRegion;
  }
  interface HTMLElementEventMap {
    "lustrous-clear": CustomEvent<void>;
  }
}
