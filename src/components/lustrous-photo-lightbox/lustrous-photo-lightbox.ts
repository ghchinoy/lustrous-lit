import { html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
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
 * `<lustrous-photo-lightbox>` — Full-screen immersive image lightbox built on `LustrousLightboxBase`.
 *
 * Displays an image fitted to the viewport over a blurred ambient backdrop with dark chrome,
 * loading skeleton, missing-media fallback, WAAPI FLIP `originRect` motion, optional
 * `slot="trigger"` opener, and `slot="actions"` bar.
 *
 * @slot - Optional custom stage content when `src` is omitted.
 * @slot trigger - Optional trigger element that opens the lightbox on click.
 * @slot actions - Optional contextual controls below the stage (e.g. `<lustrous-action-bar>`).
 * @fires load - Fired once the image finishes loading.
 * @fires error - Fired if the image fails to load.
 * @fires lustrous-close-request - `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>` (cancelable).
 * @fires lustrous-toggle - `CustomEvent<{ open: boolean }>`.
 * @fires lustrous-open-change-complete - `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
 * @csspart stage - The media stage container.
 * @csspart actions - The actions slot wrapper.
 */
@customElement("lustrous-photo-lightbox")
export class LustrousPhotoLightbox extends LustrousLightboxBase {
  /** Full-resolution image URL. */
  @property() src = "";
  /** Optional custom ambient backdrop URL (defaults to `src` once loaded). */
  @property({ attribute: "ambient-src" }) ambientSrcProp?: string;
  /** Optional CORS mode forwarded to the stage `<img>` (and to the ambient backdrop when `ambient-src` is omitted). */
  @property({ reflect: true, attribute: "cross-origin" }) crossOrigin?: LustrousLightboxCrossOrigin;
  /** Forces the loading skeleton when rendering custom slotted stage media. */
  @property({ type: Boolean }) loading = false;

  @state() private hasCustomMedia = false;

  protected override defaultHeading(): string {
    return "Image preview";
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("src")) {
      this.loaded = false;
      this.failed = false;
    } else if (changed.has("open") && this.open && this.failed) {
      this.failed = false;
    }
    if (changed.has("open") && this.open && this.isConnected && this.children) {
      this.hasCustomMedia = [...this.children].some((el) => !el.hasAttribute("slot"));
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.children) {
      this.hasCustomMedia = [...this.children].some((el) => !el.hasAttribute("slot"));
    }
  }

  private onCustomMediaSlotChange = (e: Event): void => {
    const slot = e.currentTarget as HTMLSlotElement | null;
    this.hasCustomMedia = (slot?.assignedElements().length ?? 0) > 0;
    this.onDefaultSlotChange(e);
  };

  protected override get isLoading(): boolean {
    return this.loading || (!!this.src && !this.loaded && !this.failed);
  }

  protected override get ambientSrc(): string | undefined {
    if (this.hasCustomMedia) {
      return !this.loading ? (this.ambientSrcProp ?? (this.src || undefined)) : undefined;
    }
    return this.loaded && !this.failed ? (this.ambientSrcProp ?? (this.src || undefined)) : undefined;
  }

  protected override get resolvedAmbientCrossOrigin(): LustrousLightboxCrossOrigin | undefined {
    return this.ambientSrcProp === undefined ? (this.ambientCrossOrigin ?? this.crossOrigin) : this.ambientCrossOrigin;
  }

  protected override renderMedia() {
    if (!this.src) {
      if (this.hasCustomMedia) {
        return html`<slot @slotchange=${this.onCustomMediaSlotChange}></slot>`;
      }
      return nothing;
    }
    if (this.failed) return nothing;
    return html`<img
      class=${this.loaded ? "" : "hidden"}
      src=${this.src}
      crossorigin=${this.crossOrigin ?? nothing}
      alt=${this.label}
      decoding="async"
      referrerpolicy="no-referrer"
      @load=${() => this.markLoaded()}
      @error=${() => {
        this.failed = true;
        this.dispatchEvent(new Event("error"));
      }}
    />`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-photo-lightbox": LustrousPhotoLightbox;
  }
}
