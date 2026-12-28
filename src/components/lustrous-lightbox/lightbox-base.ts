import { css, html, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { composedContains } from "../../internal/floating.js";
import { prefersReducedMotion } from "../../internal/motion.js";
import { getLustrousLabels } from "../../theme/labels.js";
import { LustrousShortcutController } from "../../theme/shortcuts.js";
import { derivedThemeDecls } from "../../theme/theme.js";
import { darkColors, lightColors, type LustrousColorToken } from "../../theme/tokens.js";
import { arrowBack } from "../../icons/arrowBack.js";
import { chevronLeft } from "../../icons/chevronLeft.js";
import { chevronRight } from "../../icons/chevronRight.js";
import { hideImage } from "../../icons/hideImage.js";
import { registerCoreLustrousIcons, renderIcon } from "../../icons/runtime.js";

registerCoreLustrousIcons({ arrowBack, chevronLeft, chevronRight, hideImage });
import "../lustrous-icon-button/lustrous-icon-button.js";
import { LustrousModal } from "../lustrous-modal/lustrous-modal.js";
import "../lustrous-skeleton/lustrous-skeleton.js";
import {
  captureLightboxOriginRect,
  LIGHTBOX_ENTER_DURATION_MS,
  LIGHTBOX_EXIT_DURATION_MS,
  playLightboxEnterTransform,
  playLightboxExitTransform,
  type LightboxOriginRect,
  type LustrousLightboxOriginRect,
} from "./lightbox-motion.js";

export { captureLightboxOriginRect, type LightboxOriginRect, type LustrousLightboxOriginRect };

/** Previous/next gallery navigation configuration for `<lustrous-photo-lightbox>` and `<lustrous-video-lightbox>`. */
export interface LustrousLightboxNavigation {
  readonly previousLabel: string;
  readonly nextLabel: string;
  readonly onPrevious?: () => void;
  readonly onNext?: () => void;
}
export type LightboxNavigation = LustrousLightboxNavigation;

/** CORS mode accepted by `cross-origin` / `ambient-cross-origin`. */
export type LustrousLightboxCrossOrigin = "" | "anonymous" | "use-credentials";

const LIGHTBOX_DARK_COLOR_KEYS: readonly LustrousColorToken[] = [
  "accent",
  "accent-container",
  "elevation1",
  "elevation2",
  "on-accent",
  "on-accent-container",
  "on-primary",
  "on-surface",
  "on-surface-low",
  "on-surface-variant",
  "outline",
  "primary",
  "scrim",
  "scrim-immersive",
  "state-disabled",
  "state-disabled-label",
  "state-focus",
  "state-hover",
  "state-pressed",
  "surface",
  "surface-bright",
  "surface-container-high",
  "surface-dim",
];

/**
 * Minimal dark-theme token subset scoped to the tokens referenced by `LustrousLightboxBase`,
 * `LustrousModal`, `<lustrous-icon-button>`, `<lustrous-skeleton>`, `lustrousStateLayer`,
 * and derived tokens. Omits unused platter & semantic color tokens to keep per-instance
 * SSR Declarative Shadow DOM stylesheets compact.
 */
export const lightboxDarkDeclarations = unsafeCSS(
  LIGHTBOX_DARK_COLOR_KEYS.map((k) => `--lustrous-color-${k}:${darkColors[k] ?? lightColors[k]};`).join("") +
    derivedThemeDecls +
    "color-scheme:dark;",
);

const MAX_STAGE_HEIGHT = "calc(100vh - 180px)";
const PLACEHOLDER_SIZE = `min(${MAX_STAGE_HEIGHT}, calc(100vw - 128px))`;

/**
 * Shared full-screen media frame for `<lustrous-photo-lightbox>` and `<lustrous-video-lightbox>`.
 *
 * Extends `<lustrous-modal>` with `scrim="immersive"`, `scrim-blur`, forced dark chrome,
 * an ambient blurred backdrop image, a stage area with loading skeleton and missing-media
 * fallback, WAAPI FLIP `originRect` enter/exit container-transform motion, gallery navigation
 * controls, a `slot="actions"` bar below the stage, and a back/close icon button.
 */
export class LustrousLightboxBase extends LustrousModal {
  static override styles = [
    ...[LustrousModal.styles].flat(),
    css`
      dialog {
        ${lightboxDarkDeclarations}
        color: var(--lustrous-color-on-surface);
        font-family: var(--lustrous-font-body);
      }
      .ambient-layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
      }
      .ambient {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        object-fit: cover;
        filter: blur(96px) saturate(2) brightness(0.45);
        transform: scale(1.4);
        opacity: 0.65;
        pointer-events: none;
      }
      .popup {
        position: fixed;
        inset: 0;
        pointer-events: none;
        animation-name: none;
      }
      .viewport {
        position: relative;
        flex-direction: column;
        gap: var(--lustrous-space-m);
        padding: var(--lustrous-space-3xl);
      }
      /* Disable LustrousModal's viewport scale/fade so the stage handles container-transform or fallback motion alone. */
      dialog[open] .viewport,
      dialog[data-ending-style] .viewport,
      :host([full-screen]) dialog[open] .viewport,
      :host([full-screen]) dialog[data-ending-style] .viewport {
        animation-name: none;
      }
      dialog[open]::backdrop,
      dialog[open] .ambient-layer {
        animation-name: lustrous-lightbox-fade-in;
        animation-duration: var(--lustrous-duration-medium250);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: both;
      }
      dialog[data-ending-style]::backdrop,
      dialog[data-ending-style] .ambient-layer {
        animation-name: lustrous-lightbox-fade-out;
        animation-duration: var(--lustrous-duration-medium250);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: both;
        pointer-events: none;
      }
      dialog[data-ending-style] .popup {
        animation-name: lustrous-lightbox-fade-out;
        animation-duration: var(--lustrous-duration-medium250);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: both;
        pointer-events: none;
      }
      .stage {
        pointer-events: auto;
        display: flex;
        align-items: center;
        justify-content: center;
        max-width: 100%;
        max-height: ${unsafeCSS(MAX_STAGE_HEIGHT)};
      }
      dialog[open] .stage.fallback-enter {
        animation-name: lustrous-lightbox-stage-in;
        animation-duration: var(--lustrous-duration-medium300);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: both;
      }
      dialog[data-ending-style] .stage.fallback-exit {
        animation-name: lustrous-lightbox-stage-out;
        animation-duration: var(--lustrous-duration-medium250);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: both;
      }
      .stage > img,
      .stage > video {
        display: block;
        max-width: 100%;
        max-height: ${unsafeCSS(MAX_STAGE_HEIGHT)};
        border-radius: var(--lustrous-radius-m);
        object-fit: contain;
      }
      :host([rounded]) .stage > img,
      :host([rounded]) .stage > video,
      :host([rounded]) .stage {
        border-radius: var(--lustrous-radius-l);
        overflow: hidden;
      }
      .stage > .hidden {
        display: none;
      }
      .loading {
        width: ${unsafeCSS(PLACEHOLDER_SIZE)};
        height: ${unsafeCSS(PLACEHOLDER_SIZE)};
        max-width: 100%;
        max-height: 100%;
        aspect-ratio: 1 / 1;
        overflow: hidden;
      }
      .loading lustrous-skeleton {
        width: 100%;
        height: 100%;
      }
      .missing {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 320px;
        height: 320px;
        max-width: 100%;
        border-radius: var(--lustrous-radius-m);
        background-color: var(--lustrous-color-surface-dim);
        color: var(--lustrous-color-on-surface-variant);
      }
      .actions {
        pointer-events: auto;
      }
      .back {
        position: absolute;
        z-index: 1;
        top: var(--lustrous-space-m);
        inset-inline-start: var(--lustrous-space-3xl);
        pointer-events: auto;
      }
      .nav {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        pointer-events: auto;
      }
      dialog[open] .actions,
      dialog[open] .nav,
      dialog[open] .back {
        animation-name: lustrous-lightbox-fade-in;
        animation-delay: var(--lustrous-duration-short100);
        animation-duration: var(--lustrous-duration-short200);
        animation-timing-function: var(--lustrous-easing-standard);
        animation-fill-mode: both;
      }
      dialog[data-ending-style] .actions,
      dialog[data-ending-style] .nav,
      dialog[data-ending-style] .back {
        animation-name: lustrous-lightbox-fade-out;
        animation-delay: var(--lustrous-duration-instant);
        animation-duration: var(--lustrous-duration-short150);
        animation-timing-function: var(--lustrous-easing-linear);
        animation-fill-mode: both;
      }
      .nav-prev {
        inset-inline-start: var(--lustrous-space-l);
      }
      .nav-next {
        inset-inline-end: var(--lustrous-space-l);
      }
      @keyframes lustrous-lightbox-fade-in {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      @keyframes lustrous-lightbox-fade-out {
        from {
          opacity: 1;
        }
        to {
          opacity: 0;
        }
      }
      @keyframes lustrous-lightbox-stage-in {
        from {
          opacity: 0;
          transform: scale(0.92);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      @keyframes lustrous-lightbox-stage-out {
        from {
          transform: scale(1);
        }
        to {
          transform: scale(0.92);
        }
      }
      @media (max-width: 768px) {
        .back {
          inset-inline-start: var(--lustrous-space-m);
        }
        .nav-prev {
          inset-inline-start: var(--lustrous-space-s);
        }
        .nav-next {
          inset-inline-end: var(--lustrous-space-s);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        dialog[open]::backdrop,
        dialog[open] .ambient-layer,
        dialog[data-ending-style]::backdrop,
        dialog[data-ending-style] .ambient-layer,
        dialog[data-ending-style] .popup,
        dialog[open] .actions,
        dialog[open] .nav,
        dialog[open] .back,
        dialog[data-ending-style] .actions,
        dialog[data-ending-style] .nav,
        dialog[data-ending-style] .back,
        dialog[open] .stage.fallback-enter,
        dialog[data-ending-style] .stage.fallback-exit {
          animation-name: none;
        }
      }
      @media (forced-colors: active) {
        .missing {
          border: 1px solid CanvasText;
        }
      }
    `,
  ];

  /** Accessible title of the lightbox dialog and media element. */
  @property() heading = "";
  /** Accessible label for the close button (defaults to `getLustrousLabels().close`). */
  @property({ attribute: "close-label" }) closeLabel = "";
  /** Applies a larger `l` (`14px`) corner radius to the media stage. */
  @property({ type: Boolean, reflect: true }) rounded = false;
  /** Optional previous/next gallery navigation controls and RTL-aware ArrowLeft/ArrowRight shortcuts. */
  @property({ attribute: false }) navigation?: LustrousLightboxNavigation;
  /** Viewport-relative bounds captured from the trigger thumbnail for FLIP container-transform motion. Property only. */
  @property({ attribute: false }) originRect?: LightboxOriginRect | null;
  /** Optional CORS mode forwarded to the blurred ambient backdrop `<img>`. */
  @property({ reflect: true, attribute: "ambient-cross-origin" }) ambientCrossOrigin?: LustrousLightboxCrossOrigin;

  @query(".stage") private stageEl?: HTMLElement;
  @query(".back") private backButtonEl?: HTMLElement & { updateComplete?: Promise<unknown> };
  @query(".nav-prev") private prevButtonEl?: HTMLElement & { disabled?: boolean; updateComplete?: Promise<unknown> };
  @query(".nav-next") private nextButtonEl?: HTMLElement & { disabled?: boolean; updateComplete?: Promise<unknown> };
  @state() protected loaded = false;
  @state() protected failed = false;
  @state() private enteredWithOrigin = false;
  @state() private mediaMounted = false;
  private hasPlayedEnter = false;
  private activeEnterAnim: Animation | null = null;
  private activeExitAnim: Animation | null = null;
  private pendingNavFocusFallback: "prev" | "next" | null = null;

  private readonly prevShortcut = new LustrousShortcutController(this, {
    keys: "ArrowLeft",
    enabled: false,
    phase: "capture",
    scope: this.shortcutScope,
    onTrigger: (e) => this.handleArrowKey(e, "left"),
  });

  private readonly nextShortcut = new LustrousShortcutController(this, {
    keys: "ArrowRight",
    enabled: false,
    phase: "capture",
    scope: this.shortcutScope,
    onTrigger: (e) => this.handleArrowKey(e, "right"),
  });

  constructor() {
    super();
    this.scrim = "immersive";
    this.scrimBlur = true;
  }

  private handleArrowKey(event: KeyboardEvent, physical: "left" | "right"): boolean {
    const origin = event.composedPath()[0];
    if (typeof HTMLMediaElement !== "undefined" && origin instanceof HTMLMediaElement) {
      return false;
    }
    const isRtl = getComputedStyle(this.dialog ?? this).direction === "rtl";
    const goesBack = (physical === "left") !== isRtl;
    const handler = goesBack ? this.navigation?.onPrevious : this.navigation?.onNext;
    if (!handler) return false;
    handler();
    return true;
  }

  override disconnectedCallback(): void {
    this.cancelStageAnimations();
    this.hasPlayedEnter = false;
    this.enteredWithOrigin = false;
    if (!this.open) {
      this.mediaMounted = false;
      this.loaded = false;
    }
    this.pendingNavFocusFallback = null;
    super.disconnectedCallback();
  }

  protected override getEnterDurationMs(): number {
    if (prefersReducedMotion()) return 0;
    return this.originRect ? LIGHTBOX_ENTER_DURATION_MS : 300;
  }

  protected override getExitDurationMs(): number {
    return prefersReducedMotion() ? 0 : LIGHTBOX_EXIT_DURATION_MS;
  }

  protected override onCloseComplete(): void {
    this.cancelStageAnimations();
    if (!this.open) {
      this.mediaMounted = false;
      this.loaded = false;
    }
  }

  private cancelStageAnimations(): void {
    this.activeEnterAnim?.cancel();
    this.activeEnterAnim = null;
    this.activeExitAnim?.cancel();
    this.activeExitAnim = null;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("heading") || !this.label) {
      this.label = this.heading || this.defaultHeading();
    }
    if (changed.has("open")) {
      if (this.open) {
        this.mediaMounted = true;
        this.enteredWithOrigin = Boolean(this.originRect);
      } else if (changed.get("open") === true) {
        this.enteredWithOrigin = false;
        if (this.getExitDurationMs() <= 0 || !this.dialog?.open) {
          this.mediaMounted = false;
          this.loaded = false;
        }
      }
    }
    if (changed.has("open") || changed.has("navigation")) {
      const hasNav = this.open && Boolean(this.navigation?.onPrevious || this.navigation?.onNext);
      this.prevShortcut.setEnabled(hasNav);
      this.nextShortcut.setEnabled(hasNav);
    }
    if (changed.has("navigation") && this.open && typeof document !== "undefined") {
      const active = LustrousModal.deepActive();
      if (this.prevButtonEl && composedContains(this.prevButtonEl, active) && !this.navigation?.onPrevious) {
        this.pendingNavFocusFallback = "prev";
      } else if (this.nextButtonEl && composedContains(this.nextButtonEl, active) && !this.navigation?.onNext) {
        this.pendingNavFocusFallback = "next";
      } else {
        this.pendingNavFocusFallback = null;
      }
    } else if (changed.has("open") && !this.open) {
      this.pendingNavFocusFallback = null;
    }
  }

  private applyNavFocusFallback(from: "prev" | "next"): void {
    if (!this.open || this.exiting || !this.isConnected) return;
    const fromEl = from === "prev" ? this.prevButtonEl : this.nextButtonEl;
    const oppositeEl =
      from === "prev"
        ? this.navigation?.onNext
          ? this.nextButtonEl
          : undefined
        : this.navigation?.onPrevious
          ? this.prevButtonEl
          : undefined;
    const target = oppositeEl ?? this.backButtonEl;
    if (!target || !target.isConnected) return;

    const innerButton = target.shadowRoot?.querySelector<HTMLButtonElement>("button");
    if (innerButton?.disabled && target.updateComplete) {
      void target.updateComplete.then(() => {
        if (!this.open || this.exiting || !this.isConnected || !target.isConnected) return;
        const current = LustrousModal.deepActive();
        const needsFallback =
          !current ||
          current === document.body ||
          current === document.documentElement ||
          current === this.dialog ||
          Boolean(fromEl && composedContains(fromEl, current));
        if (needsFallback) {
          target.focus({ preventScroll: true });
        }
      });
      return;
    }
    target.focus({ preventScroll: true });
  }

  protected override updated(changed: PropertyValues): void {
    const opening = changed.has("open") && this.open;
    const closing = changed.has("open") && !this.open && changed.get("open") === true;
    const navFallback = this.pendingNavFocusFallback;
    this.pendingNavFocusFallback = null;
    if (opening) {
      this.cancelStageAnimations();
      this.hasPlayedEnter = false;
    }
    let exitFromTransform: string | null = null;
    if (closing) {
      if (this.activeEnterAnim && this.stageEl && typeof getComputedStyle === "function") {
        exitFromTransform = getComputedStyle(this.stageEl).transform;
      }
      this.activeEnterAnim?.cancel();
      this.activeEnterAnim = null;
      this.hasPlayedEnter = false;
    }
    super.updated(changed);
    if (navFallback) {
      this.applyNavFocusFallback(navFallback);
    }
    if (this.open && !this.isLoading && !this.hasPlayedEnter && !this.activeEnterAnim && this.dialog?.open) {
      this.hasPlayedEnter = true;
      const anim = playLightboxEnterTransform(this.stageEl ?? null, this.originRect ?? null);
      if (anim) {
        this.activeEnterAnim = anim;
        anim.finished.then(
          () => {
            if (this.activeEnterAnim === anim) this.activeEnterAnim = null;
          },
          () => {
            if (this.activeEnterAnim === anim) this.activeEnterAnim = null;
          },
        );
      }
    }
    if (closing && this.exiting) {
      this.activeExitAnim?.cancel();
      this.activeExitAnim = null;
      const anim = playLightboxExitTransform(this.stageEl ?? null, this.originRect ?? null, exitFromTransform);
      if (anim) {
        this.activeExitAnim = anim;
        anim.finished.then(
          () => {
            if (this.activeExitAnim === anim) this.activeExitAnim = null;
          },
          () => {
            if (this.activeExitAnim === anim) this.activeExitAnim = null;
          },
        );
      }
    }
    if (!this.open && !this.exiting && this.mediaMounted) {
      this.mediaMounted = false;
      this.loaded = false;
    }
  }

  protected defaultHeading(): string {
    return "Media preview";
  }

  protected markLoaded(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.dispatchEvent(new Event("load"));
  }

  protected renderMedia(): TemplateResult | typeof nothing {
    return nothing;
  }

  protected get isLoading(): boolean {
    return false;
  }

  protected get ambientSrc(): string | undefined {
    return undefined;
  }

  /** Resolved CORS mode forwarded to the blurred ambient backdrop `<img>`. */
  protected get resolvedAmbientCrossOrigin(): LustrousLightboxCrossOrigin | undefined {
    return this.ambientCrossOrigin;
  }

  protected override render() {
    const surfaceMounted = this.isSurfaceMounted || this.mediaMounted;
    const showMedia = this.open || this.exiting || this.mediaMounted;
    const media = showMedia ? this.renderMedia() : nothing;
    const ambient = showMedia ? this.ambientSrc : undefined;
    const ambientCrossOrigin = showMedia ? this.resolvedAmbientCrossOrigin : undefined;
    const fallbackEnter = this.open && !this.isLoading && !this.originRect && !this.enteredWithOrigin;
    const fallbackExit = !this.open && !this.originRect;
    const stageCls = `stage ${fallbackEnter ? "fallback-enter" : ""} ${fallbackExit ? "fallback-exit" : ""}`;
    return html`<slot name="trigger" @slotchange=${this.onTriggerSlotChange}></slot>
      <dialog
        role=${this.dialogRole}
        aria-modal=${this.open ? "true" : nothing}
        data-lustrous-shortcut-scope=""
        data-lustrous-prose-direction-reset=""
        part="dialog"
        tabindex="-1"
        aria-label=${this.label || nothing}
        @cancel=${this.onCancel}
        @close=${this.onNativeClose}
        @pointerdown=${this.onPointerDown}
        @click=${this.onClick}
      >
        ${surfaceMounted
          ? html`${ambient
                ? html`<div class="ambient-layer">
                    <img
                      class="ambient"
                      src=${ambient}
                      crossorigin=${ambientCrossOrigin ?? nothing}
                      alt=""
                      aria-hidden="true"
                      referrerpolicy="no-referrer"
                    />
                  </div>`
                : nothing}
              <div class="popup" ?inert=${!this.open}>
                <lustrous-icon-button
                  class="back"
                  size="s"
                  variant="tonal"
                  icon="arrowBack"
                  aria-label=${this.closeLabel || getLustrousLabels().close}
                  @click=${() => this.requestClose("dismiss")}
                ></lustrous-icon-button>
                <div part="viewport" class="viewport">
                  <div part="stage" class=${stageCls}>
                    ${showMedia
                      ? html`${this.isLoading
                          ? html`<div class="loading"><lustrous-skeleton shape="rect" border-radius="m"></lustrous-skeleton></div>`
                          : nothing}${media === nothing
                          ? html`<div class="missing" role="img" aria-label="Media unavailable">${renderIcon("hideImage", "xl")}</div>`
                          : media}`
                      : nothing}
                  </div>
                  <div part="actions" class="actions"><slot name="actions"></slot></div>
                </div>
                ${this.navigation
                  ? html`<lustrous-icon-button
                        part="previous-button"
                        class="nav nav-prev"
                        icon="chevronLeft"
                        size="m"
                        variant="tonal"
                        ?disabled=${!this.navigation.onPrevious}
                        aria-label=${this.navigation.previousLabel}
                        @click=${() => this.navigation?.onPrevious?.()}
                      ></lustrous-icon-button>
                      <lustrous-icon-button
                        part="next-button"
                        class="nav nav-next"
                        icon="chevronRight"
                        size="m"
                        variant="tonal"
                        ?disabled=${!this.navigation.onNext}
                        aria-label=${this.navigation.nextLabel}
                        @click=${() => this.navigation?.onNext?.()}
                      ></lustrous-icon-button>`
                  : nothing}
              </div>`
          : nothing}
      </dialog>`;
  }
}
