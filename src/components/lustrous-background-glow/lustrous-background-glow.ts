import { css, html, nothing, unsafeCSS } from "lit";
import { customElement, property } from "lit/decorators.js";
import { toCss } from "../../internal/style-gen.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase } from "../../theme/theme.js";
import { breakpoints } from "../../theme/tokens.js";

const defaultTrue = {
  fromAttribute: (v: string | null) => v !== "false",
  toAttribute: (v: boolean) => (v ? null : "false"),
};

/**
 * Pre-blurred glow geometry, white on transparent, stacked as a two-frame vertical sprite
 * (frame 0 = body, frame 1 = bloom).
 */
export const LUSTROUS_GLOW_MASK_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1484' height='2070' viewBox='0 0 1484 2070'%3E%3Csvg y='0' width='1484' height='1035' viewBox='-125 -125 1484 1035'%3E%3Cfilter id='b' x='-125' y='-125' width='1484' height='1035' filterUnits='userSpaceOnUse' color-interpolation-filters='sRGB'%3E%3CfeGaussianBlur stdDeviation='125'/%3E%3C/filter%3E%3Cpath d='M984 371.5C984 438.603 929.603 493 862.5 493L757.001 493C737.446 518.534 706.646 535 672 535L530 535C482.421 535 442.096 503.945 428.187 461L333 461C287.16 461 250 423.84 250 378C250 332.16 287.16 295 333 295L436 295C461.803 295 484.856 306.774 500.079 325.242C509.574 322.482 519.614 321 530 321L594.963 321C614.133 279.107 656.416 250 705.5 250L862.5 250C929.603 250 984 304.397 984 371.5Z' fill='%23fff' filter='url(%23b)'/%3E%3C/svg%3E%3Csvg y='1035' width='1484' height='1035' viewBox='-125 -125 1484 1035'%3E%3Cfilter id='l' x='98.091' y='-60.0699' width='996.375' height='638.3739' filterUnits='userSpaceOnUse' color-interpolation-filters='sRGB'%3E%3CfeGaussianBlur stdDeviation='50'/%3E%3C/filter%3E%3Cpath d='M937.763 365.306C931.06 403.1 894.988 428.304 857.194 421.601L593.312 374.801C580.83 372.587 569.723 367.169 560.684 359.545C536.389 372.614 507.684 377.898 478.412 372.707L363.21 352.276C294.148 340.027 248.091 274.111 260.339 205.049C272.588 135.987 338.503 89.9301 407.565 102.178L522.768 122.61C581.653 133.053 623.814 182.513 627.368 239.672L881.467 284.737C919.261 291.44 944.466 327.512 937.763 365.306Z' fill='%23fff' filter='url(%23l)'/%3E%3C/svg%3E%3C/svg%3E";

export type LustrousBackgroundGlowVariant = "radial" | "linear" | "masked";
export type LustrousBackgroundGlowTint = "accent" | "tertiary" | "neutral";

/**
 * `<lustrous-background-glow>` — Ambient decorative glow for zero-state and
 * landing views, adapting automatically across light and dark Mineral Slate themes.
 *
 * - `radial` (default): blurred capsule (max 794×300px) centered just below the
 *   middle of its container on desktop; bottom-anchored wash on mobile (≤768px).
 * - `linear`: full-bleed 45° wash.
 * - `masked`: two-frame SVG mask (`body` + `50%` `bloom` layers).
 *
 * Positioned `absolute` with `inset: 0`: place it first inside a `position: relative`
 * container, with foreground content after it. Decorative (`aria-hidden="true"`),
 * no pointer events, disables animation under `prefers-reduced-motion: reduce`, and
 * hides under `forced-colors: active`.
 */
@customElement("lustrous-background-glow")
export class LustrousBackgroundGlow extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        --_lustrous-glow: var(--lustrous-color-surface-accent);
        position: absolute;
        inset: 0;
        pointer-events: none;
        user-select: none;
        width: 100%;
      }
      :host([tint="neutral"]) {
        --_lustrous-glow: var(--lustrous-color-outline-variant);
      }
      :host([tint="tertiary"]) {
        background-image: none !important;
      }
      :host::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        opacity: 0;
        transition: opacity var(--lustrous-duration-long500) var(--lustrous-easing-standard);
      }
      :host([tint="tertiary"])::after {
        opacity: 1;
      }
      :host([variant="radial"]),
      :host(:not([variant])) {
        inset: auto;
        top: calc(50% + 44px);
        left: 50%;
        max-width: 794px;
        height: 300px;
        border-radius: 188px;
        transform: translate(-50%, -50%);
        filter: blur(125px);
        background-image: radial-gradient(
          ellipse 100% 100% at 53% 8%,
          var(--lustrous-color-surface) 0%,
          color-mix(in srgb, var(--lustrous-color-surface) 50%, var(--_lustrous-glow)) 50%,
          var(--_lustrous-glow) 100%
        );
      }
      :host([variant="radial"])::after,
      :host(:not([variant]))::after {
        background-image:
          radial-gradient(
            ellipse 100% 100% at 53% 8%,
            var(--lustrous-color-surface) 0%,
            color-mix(in srgb, var(--lustrous-color-surface) 50%, transparent) 50%,
            transparent 100%
          ),
          radial-gradient(
            ellipse 42% 100% at 66% 81%,
            var(--lustrous-color-tertiary-container) 0%,
            var(--lustrous-color-tertiary) 50%,
            var(--lustrous-color-tertiary-container) 100%
          );
      }
      :host([variant="linear"]) {
        inset: 0;
        height: 100%;
        background-image: linear-gradient(
          45deg,
          var(--lustrous-color-surface) 45.9%,
          var(--_lustrous-glow) 100%
        );
      }
      :host([variant="linear"])::after {
        background-image: linear-gradient(
          45deg,
          var(--lustrous-color-surface) 45.9%,
          var(--lustrous-color-tertiary-container) 73%,
          var(--lustrous-color-tertiary) 100%
        );
      }
      :host([variant="masked"]) {
        inset: 0;
        height: 100%;
        overflow: clip;
      }
      :host([variant="masked"])::after {
        display: none;
      }
      .masked-layer {
        position: absolute;
        pointer-events: none;
        aspect-ratio: 1.4338;
        width: 202.18%;
        max-width: 1601.2656px;
        top: calc(50% + 44px);
        left: 50%;
        transform: translate(-50%, -50%);
        mask-image: url("${unsafeCSS(LUSTROUS_GLOW_MASK_URL)}");
        mask-position: 0 0%;
        mask-repeat: no-repeat;
        mask-size: 100% 200%;
      }
      .masked-body {
        background-color: var(--lustrous-color-surface-accent);
        transition: background-color var(--lustrous-duration-long500) var(--lustrous-easing-standard);
      }
      :host([tint="neutral"]) .masked-body {
        background-color: var(--lustrous-color-outline-variant);
      }
      .masked-tertiary {
        position: absolute;
        inset: 0;
        opacity: 0;
        transition: opacity var(--lustrous-duration-long500) var(--lustrous-easing-standard);
        background-image: radial-gradient(
          ellipse 42% 100% at 66% 81%,
          var(--lustrous-color-tertiary-container) 0%,
          var(--lustrous-color-tertiary) 50%,
          var(--lustrous-color-tertiary-container) 100%
        );
      }
      :host([tint="tertiary"]) .masked-tertiary {
        opacity: 1;
      }
      .masked-bloom {
        background-color: var(--lustrous-color-background);
        mask-position: 0 100%;
        opacity: 0.5;
      }
      :host(:not([animated="false"]):not([variant="masked"])) {
        animation: lustrous-glow-fade var(--lustrous-duration-extralong1000) var(--lustrous-easing-standard) both;
      }
      :host(:not([animated="false"]):not([variant="linear"]):not([variant="masked"])) {
        animation-name: lustrous-glow-radial;
      }
      :host([variant="masked"]:not([animated="false"])) .masked-body {
        animation: lustrous-glow-radial var(--lustrous-duration-extralong1000) var(--lustrous-easing-standard) both;
      }
      :host([variant="masked"]:not([animated="false"])) .masked-bloom {
        animation: lustrous-glow-bloom var(--lustrous-duration-extralong1000) var(--lustrous-easing-standard) both;
      }
      @keyframes lustrous-glow-radial {
        from {
          opacity: 0;
          transform: translate(-50%, -50%) scale(0);
        }
      }
      @keyframes lustrous-glow-fade {
        from {
          opacity: 0;
        }
      }
      @keyframes lustrous-glow-bloom {
        from {
          opacity: 0;
          transform: translate(-50%, -50%) scale(0);
        }
        to {
          opacity: 0.5;
          transform: translate(-50%, -50%) scale(1);
        }
      }
      @keyframes lustrous-glow-bloom-fade {
        from {
          opacity: 0;
        }
        to {
          opacity: 0.5;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        :host,
        .masked-body,
        .masked-bloom {
          animation: none !important;
        }
        :host::after,
        .masked-body,
        .masked-tertiary {
          transition: none;
        }
      }
      @media (forced-colors: active) {
        :host {
          display: none;
        }
      }
    `,
    toCss(`@media ${breakpoints.mobile} {
      :host([variant="radial"]), :host(:not([variant])) {
        top: auto; left: 0; right: 0; bottom: 0; max-width: none;
        height: calc(514px + env(safe-area-inset-bottom, 0px));
        border-radius: 0; transform: none; filter: none;
        background-image: radial-gradient(ellipse 100% 90% at 50% 0%, transparent 0%, transparent 47%,
          color-mix(in srgb, var(--_lustrous-glow) 18%, transparent) 61.2%,
          color-mix(in srgb, var(--_lustrous-glow) 39%, transparent) 74.4%,
          color-mix(in srgb, var(--_lustrous-glow) 78%, transparent) 88%,
          var(--_lustrous-glow) 100%);
      }
      :host([variant="radial"])::after, :host(:not([variant]))::after {
        background-image: radial-gradient(ellipse 100% 90% at 50% 0%, transparent 0%, transparent 47%,
          color-mix(in srgb, var(--lustrous-color-tertiary-container) 18%, transparent) 61.2%,
          color-mix(in srgb, var(--lustrous-color-tertiary-container) 39%, transparent) 74.4%,
          color-mix(in srgb, var(--lustrous-color-tertiary) 78%, transparent) 88%,
          var(--lustrous-color-tertiary) 100%);
      }
      :host(:not([animated="false"]):not([variant="linear"]):not([variant="masked"])) {
        animation-name: lustrous-glow-fade;
      }
      .masked-layer {
        top: auto; bottom: -445.7px; left: calc(50% + 45px);
        width: 1484px; max-width: none; transform: translateX(-50%);
      }
      .masked-bloom {
        bottom: -412.3px; left: calc(50% - 26.1px);
        transform: translateX(-50%) rotate(15.37deg);
      }
      :host([variant="masked"]:not([animated="false"])) .masked-body {
        animation-name: lustrous-glow-fade;
      }
      :host([variant="masked"]:not([animated="false"])) .masked-bloom {
        animation-name: lustrous-glow-bloom-fade;
      }
    }`),
  ];

  /** Geometry mode: `radial` (default), `linear`, or `masked` (two-frame SVG mask). */
  @property({ reflect: true }) variant: LustrousBackgroundGlowVariant = "radial";
  /** Glow palette: `accent` (`surface-accent` / `accent`, default), `tertiary` (Mineral Teal dual-color gradient), or `neutral` (`outline-variant`). */
  @property({ reflect: true }) tint: LustrousBackgroundGlowTint = "accent";
  /** Play the 1s entrance animation. Set `animated="false"` to disable. @default true */
  @property({ reflect: true, converter: defaultTrue }) animated = true;

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("aria-hidden", "true");
  }

  protected override render() {
    if (this.variant === "masked") {
      return html`<div class="masked-layer masked-body" data-masked-glow-layer="body">
          <div class="masked-tertiary" data-masked-glow-layer="tertiary"></div>
        </div>
        <div class="masked-layer masked-bloom" data-masked-glow-layer="bloom"></div>`;
    }
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-background-glow": LustrousBackgroundGlow;
  }
}
