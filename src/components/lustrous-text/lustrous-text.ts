import { html, unsafeCSS, type CSSResult, type PropertyValues } from "lit";
import { customElement, property } from "lit/decorators.js";
import { VISUALLY_HIDDEN } from "../../internal/a11y.js";
import { attrRules, keywordRules, spacingRules, toCss } from "../../internal/style-gen.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, typographyDeclarations } from "../../theme/theme.js";
import {
  breakpoints,
  mobileTypographySteps,
  typography,
  type LustrousTextVariant,
  type TypographyVariantSpec,
} from "../../theme/tokens.js";
import type { LustrousMarginValue, LustrousPaddingValue } from "../lustrous-box/lustrous-box.js";

export type LustrousTextTone = "default" | "error" | "positive" | "warning" | "primary" | "tertiary";
export type LustrousTextWrap = "wrap" | "nowrap" | "pre-wrap" | "truncate";

function shimmerGradient(peakColor: string): string {
  return `linear-gradient(90deg, currentColor 0%, currentColor 38%, ${peakColor} 50%, currentColor 62%, currentColor 100%)`;
}

const shimmerKeyframes = `
@keyframes lustrous-text-shimmer-sweep {
  0% {
    background-position: 100% 0;
  }
  20% {
    animation-timing-function: cubic-bezier(0.5, 0, 0.701732, 0.495819);
    background-position: 100% 0;
  }
  59.15% {
    animation-timing-function: cubic-bezier(0.302435, 0.381352, 0.55, 0.956352);
    background-position: 50% 0;
  }
  100% {
    background-position: 0% 0;
  }
}
@keyframes lustrous-text-shimmer-sweep-rtl {
  0% {
    background-position: 0% 0;
  }
  20% {
    animation-timing-function: cubic-bezier(0.5, 0, 0.701732, 0.495819);
    background-position: 0% 0;
  }
  59.15% {
    animation-timing-function: cubic-bezier(0.302435, 0.381352, 0.55, 0.956352);
    background-position: 50% 0;
  }
  100% {
    background-position: 100% 0;
  }
}
`;

function shimmerRulesFor(selector: string, rtlSelector: string, peakColor: string): string {
  return `${shimmerKeyframes}
${selector} {
  animation-name: lustrous-text-shimmer-sweep;
  animation-duration: 2s;
  animation-timing-function: var(--lustrous-easing-linear);
  animation-delay: -400ms;
  animation-iteration-count: infinite;
  background-image: ${shimmerGradient(peakColor)};
  background-position: 100% 0;
  background-repeat: no-repeat;
  background-size: 260% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
${rtlSelector} {
  animation-name: lustrous-text-shimmer-sweep-rtl;
  background-position: 0% 0;
}
@media ${breakpoints.reducedMotion} {
  ${selector},
  ${rtlSelector} {
    animation: none;
    background-image: none;
    -webkit-background-clip: border-box;
    background-clip: border-box;
    -webkit-text-fill-color: currentColor;
  }
}
@media ${breakpoints.forcedColors} {
  ${selector},
  ${rtlSelector} {
    animation: none;
    background-image: none;
    -webkit-background-clip: border-box;
    background-clip: border-box;
    -webkit-text-fill-color: currentColor;
  }
}
`;
}

/**
 * Token-grounded `background-clip: text` shimmer stylesheet for non-`<lustrous-text>` hosts.
 * Add `lustrousTextShimmer` to `static styles` and apply the `lustrous-text-shimmer` class
 * to sweep an RTL-aware highlight across active/loading text while preserving WCAG AA contrast;
 * customize the highlight peak with `--lustrous-text-shimmer-color`. Automatically disabled under
 * `prefers-reduced-motion` and `forced-colors`.
 */
export const lustrousTextShimmer: CSSResult = unsafeCSS(
  shimmerRulesFor(
    ".lustrous-text-shimmer",
    ".lustrous-text-shimmer:dir(rtl)",
    "var(--lustrous-text-shimmer-color, var(--lustrous-color-on-surface-variant))",
  ),
);

const hostShimmerRules = `
:host([shimmer]) {
  --_lustrous-shimmer-color: var(--lustrous-text-shimmer-color, var(--lustrous-color-on-surface-variant));
}
:host([shimmer][muted]),
:host([shimmer][tone="primary"]),
:host([shimmer][tone="error"]),
:host([shimmer][tone="positive"]),
:host([shimmer][tone="warning"]),
:host([shimmer][tone="tertiary"]) {
  --_lustrous-shimmer-color: var(--lustrous-text-shimmer-color, var(--lustrous-color-on-surface));
}
${shimmerRulesFor(":host([shimmer]) .shimmer-inner", ":host([shimmer]:dir(rtl)) .shimmer-inner", "var(--_lustrous-shimmer-color)")}
`;

function mobileStepDeclarations(to: LustrousTextVariant): string {
  const step: TypographyVariantSpec = typography[to];
  return [
    `font-weight: ${step.weight ?? 400};`,
    `font-variation-settings: ${step.axes ?? "normal"};`,
    `letter-spacing: ${step.letterSpacing ?? "normal"};`,
    `text-transform: ${step.textTransform ?? "none"};`,
  ].join(" ");
}

const variantRules = attrRules(
  "variant",
  Object.fromEntries((Object.keys(typography) as LustrousTextVariant[]).map((v) => [v, typographyDeclarations(v)])),
);

const toneRules = attrRules("tone", {
  default: "color: inherit;",
  error: "color: var(--lustrous-color-error);",
  positive: "color: var(--lustrous-color-positive);",
  warning: "color: var(--lustrous-color-warning);",
  primary: "color: var(--lustrous-color-primary);",
  tertiary: "color: var(--lustrous-color-tertiary);",
});

/**
 * `<lustrous-text>` — Typography primitive. Inline by default; `block`, `heading="1"…"6"`,
 * `wrap="truncate"`, and `max-lines` render block-level.
 *
 * @slot - Text content.
 * @cssprop --lustrous-text-muted - Secondary text color (automatically adapted by `<lustrous-box background>`).
 * @cssprop --lustrous-text-shimmer-color - Highlight sweep color used when `shimmer` is active (defaults to `--lustrous-color-on-surface-variant` on default text and `--lustrous-color-on-surface` on muted or toned text).
 */
@customElement("lustrous-text")
export class LustrousText extends LustrousElement {
  static override styles = [
    lustrousBase,
    toCss(
      `:host { display: inline; margin: 0; ${typographyDeclarations("body-medium")} }`,
      variantRules,
      toneRules,
      `:host([muted]) { color: var(--lustrous-text-muted); }`,
      hostShimmerRules,
      `:host([block]), :host([heading]) { display: block; }`,
      attrRules("wrap", {
        wrap: "white-space: normal;",
        nowrap: "white-space: nowrap;",
        "pre-wrap": "white-space: pre-wrap;",
        truncate: "display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;",
      }),
      `:host([max-lines]) { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; -webkit-line-clamp: var(--_lustrous-max-lines); line-clamp: var(--_lustrous-max-lines); }`,
      attrRules("max-lines", { "1": "--_lustrous-max-lines: 1;", "2": "--_lustrous-max-lines: 2;", "3": "--_lustrous-max-lines: 3;" }),
      keywordRules("text-align", "text-align", ["start", "end", "center", "justify"]),
      keywordRules("overflow-wrap", "overflow-wrap", ["normal", "break-word", "anywhere"]),
      spacingRules("padding"),
      spacingRules("margin"),
      `@media ${breakpoints.mobile} {\n${attrRules(
        "variant",
        Object.fromEntries(
          Object.entries(mobileTypographySteps).map(([v, to]) => [v, mobileStepDeclarations(to as LustrousTextVariant)]),
        ),
      )}\n${attrRules(
        "mobile-variant",
        Object.fromEntries((Object.keys(typography) as LustrousTextVariant[]).map((v) => [v, typographyDeclarations(v)])),
      )}\n}`,
      `:host([visually-hidden]) { ${VISUALLY_HIDDEN} }`,
    ),
  ];

  @property({ reflect: true }) variant: LustrousTextVariant = "body-medium";
  @property({ reflect: true, attribute: "mobile-variant" }) mobileVariant?: LustrousTextVariant;
  @property({ reflect: true }) tone?: LustrousTextTone;
  @property({ type: Boolean, reflect: true }) muted = false;
  /**
   * Sweeps an RTL-aware token-grounded `background-clip: text` highlight shimmer across active/loading text
   * while maintaining WCAG AA (>= 4.5:1) contrast across every animation frame.
   * Automatically disabled under `prefers-reduced-motion` and `forced-colors`.
   */
  @property({ type: Boolean, reflect: true }) shimmer = false;
  @property({ reflect: true }) wrap?: LustrousTextWrap;
  @property({ type: Number, reflect: true, attribute: "max-lines" }) maxLines?: 1 | 2 | 3;
  @property({ reflect: true, attribute: "text-align" }) textAlign?: "start" | "end" | "center" | "justify";
  @property({ reflect: true, attribute: "overflow-wrap" }) overflowWrap?: "normal" | "break-word" | "anywhere";
  @property({ type: Boolean, reflect: true }) block = false;
  @property({ type: Boolean, reflect: true, attribute: "visually-hidden" }) visuallyHidden = false;
  /**
   * Semantic heading level (`1`–`6`). Renders block-level and reflects `role="heading"` and
   * `aria-level` on the host element (alongside `ElementInternals`) unless a custom non-heading
   * `role` is explicitly set by the consumer.
   */
  @property({ type: Number, reflect: true }) heading?: 1 | 2 | 3 | 4 | 5 | 6;

  @property({ reflect: true }) padding?: LustrousPaddingValue;
  @property({ reflect: true, attribute: "mobile-padding" }) mobilePadding?: LustrousPaddingValue;
  @property({ reflect: true }) margin?: LustrousMarginValue;

  readonly internals: ElementInternals | undefined =
    typeof this.attachInternals === "function" ? this.attachInternals() : undefined;

  private managedHeadingRole = false;
  private managedAriaLevel = false;

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has("heading")) {
      const raw = this.heading;
      const level =
        typeof raw === "number" && Number.isInteger(raw) && raw >= 1 && raw <= 6
          ? (raw as 1 | 2 | 3 | 4 | 5 | 6)
          : undefined;
      const hasCustomRole =
        typeof this.hasAttribute === "function" &&
        this.hasAttribute("role") &&
        this.getAttribute("role") !== "heading";

      if (this.internals) {
        this.internals.role = level && !hasCustomRole ? "heading" : null;
        this.internals.ariaLevel = level && !hasCustomRole ? String(level) : null;
      }

      if (typeof this.setAttribute === "function") {
        if (level) {
          if (!hasCustomRole) {
            if (this.getAttribute("role") !== "heading") {
              this.setAttribute("role", "heading");
            }
            this.managedHeadingRole = true;
            const levelText = String(level);
            if (this.getAttribute("aria-level") !== levelText) {
              this.setAttribute("aria-level", levelText);
            }
            this.managedAriaLevel = true;
          }
        } else {
          if (this.managedHeadingRole && this.getAttribute("role") === "heading") {
            this.removeAttribute("role");
          }
          this.managedHeadingRole = false;
          if (this.managedAriaLevel) {
            this.removeAttribute("aria-level");
          }
          this.managedAriaLevel = false;
        }
      }
    }
  }

  protected override render() {
    return this.shimmer ? html`<span class="shimmer-inner"><slot></slot></span>` : html`<slot></slot>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-text": LustrousText;
  }
}
