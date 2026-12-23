import { html, nothing, type PropertyValues } from "lit";
import { customElement, property, query } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { repeat } from "lit/directives/repeat.js";
import { prefersReducedMotion } from "../../internal/motion.js";
import {
  LustrousLightboxBase,
  captureLightboxOriginRect,
  type LightboxNavigation,
  type LightboxOriginRect,
  type LustrousLightboxCrossOrigin,
  type LustrousLightboxNavigation,
  type LustrousLightboxOriginRect,
} from "../lustrous-lightbox/lightbox-base.js";

export {
  captureLightboxOriginRect,
  type LightboxNavigation,
  type LightboxOriginRect,
  type LustrousLightboxCrossOrigin,
  type LustrousLightboxNavigation,
  type LustrousLightboxOriginRect,
};

/**
 * `<lustrous-video-lightbox>` — Full-screen immersive video player lightbox built on `LustrousLightboxBase`.
 *
 * Renders a native `<video controls playsinline>` over a dark immersive backdrop with optional `poster`,
 * WebVTT `captions-src` and `descriptions-src` tracks, WAAPI FLIP `originRect` motion, opt-in `autoplay`
 * (respecting `prefers-reduced-motion: reduce`), `muted` playback, and automatic `pause()` on close.
 *
 * @slot trigger - Optional trigger element that opens the lightbox on click.
 * @slot actions - Optional contextual controls below the stage (e.g. `<lustrous-action-bar>`).
 * @fires load - Fired once video metadata or the first frame is ready (`loadedmetadata` / `loadeddata`).
 * @fires error - Fired if video playback/loading fails.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>` (cancelable).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>`.
 * @fires lustrous-open-change-complete - `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
 * @csspart stage - The media stage container.
 * @csspart actions - The actions slot wrapper.
 */
@customElement("lustrous-video-lightbox")
export class LustrousVideoLightbox extends LustrousLightboxBase {
  /** Video stream or file URL. */
  @property() src = "";
  /** Poster image displayed prior to playback and blurred as the ambient backdrop. */
  @property() poster?: string;
  /** Optional WebVTT captions URL (`<track kind="captions">`). */
  @property({ attribute: "captions-src" }) captionsSrc?: string;
  /** Accessible track label when `captions-src` is provided. @default "Captions" */
  @property({ attribute: "captions-label" }) captionsLabel = "Captions";
  /** BCP-47 language code for `captions-src`. @default "en" */
  @property({ attribute: "captions-srclang" }) captionsSrclang = "en";
  /** Optional WebVTT audio descriptions URL (`<track kind="descriptions">`). */
  @property({ attribute: "descriptions-src" }) descriptionsSrc?: string;
  /** Accessible track label when `descriptions-src` is provided. @default "Audio descriptions" */
  @property({ attribute: "descriptions-label" }) descriptionsLabel = "Audio descriptions";
  /** BCP-47 language code for `descriptions-src`. @default "en" */
  @property({ attribute: "descriptions-srclang" }) descriptionsSrclang = "en";
  /** Opts into automatic playback when opened unless `prefers-reduced-motion: reduce` is active (`autoplay="false"` disables). @default false */
  @property({
    converter: {
      fromAttribute: (v: string | null) => v !== null && v !== "false",
      toAttribute: (v: boolean) => (v ? "" : null),
    },
  })
  autoplay = false;
  /** Mutes audio output on the inner `<video>` element. @default false */
  @property({ type: Boolean }) muted = false;

  @query("video") private video?: HTMLVideoElement;

  /** Reference to the inner `<video>` element when rendered. */
  get videoElement(): HTMLVideoElement | undefined {
    return this.video ?? undefined;
  }

  protected override defaultHeading(): string {
    return "Video preview";
  }

  override disconnectedCallback(): void {
    this.video?.pause();
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has("open") && !this.open && this.isConnected) {
      this.video?.pause();
    }
    super.willUpdate(changed);
    if (changed.has("src")) {
      this.loaded = false;
      this.failed = false;
    } else if (changed.has("open") && this.open && this.failed) {
      this.failed = false;
    }
  }

  private get willAutoplay(): boolean {
    return this.autoplay && !prefersReducedMotion();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const v = this.video;
    if (!v) return;
    if ((changed.has("open") || changed.has("src")) && this.open && this.willAutoplay) {
      void v.play().catch(() => {});
    }
  }

  protected override get isLoading(): boolean {
    if (!this.willAutoplay) return false;
    return !this.poster && !this.loaded && !this.failed && !!this.src;
  }

  protected override get ambientSrc(): string | undefined {
    return this.failed ? undefined : this.poster;
  }

  protected override renderMedia() {
    if (!this.src || this.failed) return nothing;
    return html`${repeat(
      [this.src],
      (src) => src,
      (src) => html`<video
        class=${this.isLoading ? "hidden" : ""}
        src=${src}
        poster=${ifDefined(this.poster)}
        aria-label=${this.label}
        controls
        playsinline
        ?muted=${this.muted}
        .muted=${this.muted}
        preload="metadata"
        @loadedmetadata=${() => this.markLoaded()}
        @loadeddata=${() => this.markLoaded()}
        @error=${() => {
          this.failed = true;
          this.dispatchEvent(new Event("error"));
        }}
      >
        ${this.captionsSrc
          ? html`<track
              kind="captions"
              src=${this.captionsSrc}
              srclang=${this.captionsSrclang}
              label=${this.captionsLabel}
              default
            />`
          : nothing}
        ${this.descriptionsSrc
          ? html`<track
              kind="descriptions"
              src=${this.descriptionsSrc}
              srclang=${this.descriptionsSrclang}
              label=${this.descriptionsLabel}
            />`
          : nothing}
      </video>`,
    )}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-video-lightbox": LustrousVideoLightbox;
  }
}
