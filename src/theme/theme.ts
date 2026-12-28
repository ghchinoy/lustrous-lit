import { css, unsafeCSS, type CSSResult } from "lit";
import {
  breakpoints,
  buttonSize,
  darkColors,
  durations,
  easings,
  focusRing,
  fonts,
  iconButtonSize,
  iconScale,
  lightColors,
  menuCompactItem,
  mobileTypeScale,
  mobileTypographySteps,
  motion,
  platterMaterialDark,
  platterMaterialLight,
  platterMaterialLightColors,
  platterMaterialLightShadows,
  radius,
  spacing,
  typeScale,
  typography,
  zIndex,
  type LustrousColorToken,
  type LustrousTextVariant,
  type TypographyVariantSpec,
} from "./tokens.js";

const colorDecls = (colors: Record<string, string | undefined>): string =>
  Object.entries(colors)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `--lustrous-color-${k}:${v};`)
    .join("");

const prefixedDecls = (prefix: string, entries: Record<string, string | undefined>): string =>
  Object.entries(entries)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${prefix}${k}:${v};`)
    .join("");

/**
 * Derived tokens that reference color tokens must be re-declared wherever colors
 * change, because CSS custom properties resolve `var()` on the declaring element.
 */
export const derivedThemeDecls =
  "--lustrous-elevation-level1:0 1px 2px 0 var(--lustrous-color-elevation1), 0 4px 12px -2px var(--lustrous-color-elevation1);" +
  "--lustrous-elevation-level2:0 4px 8px -2px var(--lustrous-color-elevation1), 0 16px 32px -4px var(--lustrous-color-elevation2);" +
  "--lustrous-text-muted:var(--lustrous-color-on-surface-variant);" +
  "--lustrous-surface-control:var(--lustrous-color-surface-container-high);" +
  "--lustrous-button-accent-background:var(--lustrous-color-accent);" +
  "--lustrous-button-accent-foreground:var(--lustrous-color-on-accent);" +
  "--lustrous-button-accent-muted-foreground:var(--lustrous-color-on-accent);" +
  "--lustrous-focus-ring-color:var(--lustrous-color-on-surface);" +
  "--lustrous-color-selection-border:var(--lustrous-color-primary);";

const platterLightDecls = [
  prefixedDecls("--lustrous-platter-", platterMaterialLight),
  prefixedDecls("--lustrous-platter-", platterMaterialLightColors),
  `--lustrous-platter-elevation-level1:${platterMaterialLightShadows.elevation1};`,
  `--lustrous-platter-elevation-level2:${platterMaterialLightShadows.elevation2};`,
  `--lustrous-platter-submenu-open-bg:${platterMaterialLightColors["state-pressed"]};`,
].join("");

const platterDarkSurfaceColors = Object.fromEntries(
  (Object.keys(platterMaterialLightColors) as (keyof typeof platterMaterialLightColors & LustrousColorToken)[]).map(
    (k) => [k, darkColors[k] ?? lightColors[k]],
  ),
);

const platterDarkDecls = [
  prefixedDecls("--lustrous-platter-", platterMaterialDark),
  prefixedDecls("--lustrous-platter-", platterDarkSurfaceColors),
  `--lustrous-platter-elevation-level1:0 1px 2px 0 ${darkColors.elevation1}, 0 4px 12px -2px ${darkColors.elevation1};`,
  `--lustrous-platter-elevation-level2:0 4px 8px -2px ${darkColors.elevation1}, 0 16px 32px -4px ${darkColors.elevation2};`,
  `--lustrous-platter-submenu-open-bg:${platterMaterialDark["background-hover"]};`,
].join("");

const staticDecls = [
  ...Object.entries(spacing).map(([k, v]) => `--lustrous-space-${k}:${v};`),
  ...Object.entries(radius).map(([k, v]) => `--lustrous-radius-${k}:${v};`),
  ...Object.entries(zIndex).map(([k, v]) => `--lustrous-z-${k}:${v};`),
  ...Object.entries(fonts).map(([k, v]) => `--lustrous-font-${k}:${v};`),
  prefixedDecls("--lustrous-type-scale-", typeScale),
  prefixedDecls("--lustrous-button-size-", buttonSize),
  prefixedDecls("--lustrous-icon-button-size-", iconButtonSize),
  prefixedDecls("--lustrous-icon-size-", iconScale),
  ...Object.entries(focusRing).map(([k, v]) => `--lustrous-focus-ring-${k}:${v};`),
  ...Object.entries(durations).map(([k, v]) => `--lustrous-duration-${k}:${v};`),
  ...Object.entries(easings).map(([k, v]) => `--lustrous-easing-${k}:${v};`),
  ...Object.entries(motion).map(([k, v]) => `--lustrous-motion-${k}:${v};`),
  "--lustrous-link-underline-color:currentColor;",
  "--lustrous-link-underline-thickness:0.08em;",
  "--lustrous-snackbar-top-offset:0px;",
  "--lustrous-snackbar-bottom-offset:0px;",
  "--lustrous-tooltip-max-width:200px;",
  `--lustrous-menu-compact-label-size:${menuCompactItem.labelSize};`,
  `--lustrous-menu-compact-label-line-height:${menuCompactItem.labelLineHeight};`,
  `--lustrous-menu-compact-padding-inline:${menuCompactItem.paddingInline};`,
  `--lustrous-menu-compact-content-gap:${menuCompactItem.contentGap};`,
  `--lustrous-menu-compact-badge-padding-inline:${menuCompactItem.badgePaddingInline};`,
].join("");

const lightDecls = `${colorDecls(lightColors)}${platterLightDecls}${derivedThemeDecls}color-scheme:light;`;
const darkDecls = `${colorDecls(darkColors)}${platterDarkDecls}${derivedThemeDecls}color-scheme:dark;`;
const mobileTypeScaleDecls = prefixedDecls("--lustrous-type-scale-", mobileTypeScale);

const DARK = `[data-theme="dark"],[data-lustrous-theme="dark"]`;
const LIGHT = `[data-theme="light"],[data-lustrous-theme="light"]`;
const SYSTEM = `[data-theme="system"],[data-lustrous-theme="system"]`;

const TYPE_SCALE_VARIANTS: Partial<Record<LustrousTextVariant, readonly [size: string, lineHeight: string]>> = {
  "display-large": ["display-large-size", "display-large-line-height"],
  "display-medium": ["display-medium-size", "display-medium-line-height"],
  "display-small": ["display-small-size", "display-small-line-height"],
  "headline-large": ["headline-large-size", "headline-large-line-height"],
  "headline-medium": ["headline-medium-size", "headline-medium-line-height"],
  "headline-small": ["headline-small-size", "headline-small-line-height"],
  "body-large": ["body-large-size", "body-large-line-height"],
  "body-large-emphasized": ["body-large-size", "body-large-line-height"],
  "body-medium": ["body-medium-size", "body-medium-line-height"],
  "body-medium-emphasized": ["body-medium-size", "body-medium-line-height"],
  "body-small": ["body-small-size", "body-small-line-height"],
  "body-small-emphasized": ["body-small-size", "body-small-line-height"],
  lead: ["lead-size", "lead-line-height"],
  callout: ["callout-size", "callout-line-height"],
  caption: ["caption-size", "caption-line-height"],
  overline: ["overline-size", "overline-line-height"],
};

/** CSS declarations (no selector) for one typography variant. */
export function typographyDeclarations(variant: LustrousTextVariant): string {
  const t: TypographyVariantSpec = typography[variant];
  const scale = TYPE_SCALE_VARIANTS[variant];
  const parts = [
    `font-family: var(--lustrous-font-${t.family});`,
    `font-size: ${scale ? `var(--lustrous-type-scale-${scale[0]})` : t.size};`,
    `line-height: ${scale ? `var(--lustrous-type-scale-${scale[1]})` : t.lineHeight};`,
    `font-weight: ${t.weight ?? 400};`,
    `font-style: ${t.italic ? "italic" : "normal"};`,
    `font-variation-settings: ${t.axes ?? "normal"};`,
  ];
  if (t.letterSpacing) parts.push(`letter-spacing: ${t.letterSpacing};`);
  if (t.textTransform) parts.push(`text-transform: ${t.textTransform};`);
  return parts.join(" ");
}

function mobileStepDeclarations(to: LustrousTextVariant): string {
  const step: TypographyVariantSpec = typography[to];
  return [
    `font-weight: ${step.weight ?? 400};`,
    `font-variation-settings: ${step.axes ?? "normal"};`,
    `letter-spacing: ${step.letterSpacing ?? "normal"};`,
    `text-transform: ${step.textTransform ?? "none"};`,
  ].join(" ");
}

/**
 * Typography declarations for use inside component styles:
 *
 * ```ts
 * static styles = css`.label { ${lustrousType("body-small-emphasized")} }`;
 * ```
 */
export function lustrousType(variant: LustrousTextVariant): CSSResult {
  return unsafeCSS(typographyDeclarations(variant));
}

const typographyClasses = [
  ...(Object.keys(typography) as LustrousTextVariant[]).map((v) => `.lustrous-${v}{${typographyDeclarations(v)}}`),
  // Mobile (≤768px): size/line-height come from `--lustrous-type-scale-*` on `:root`;
  // emit only weight, variation axes, letter-spacing, and text-transform so consumer scale overrides persist on mobile.
  `@media ${breakpoints.mobile}{`,
  ...Object.entries(mobileTypographySteps).map(
    ([v, to]) => `.lustrous-${v}{${mobileStepDeclarations(to as LustrousTextVariant)}}`,
  ),
  "}",
].join("");

/**
 * Complete document-level Lustrous theme stylesheet (minified raw CSS text).
 * Identical to `dist/lustrous-theme.css` (minus its header comment).
 *
 * Wrapped in `@layer lustrous` so any unlayered consumer CSS wins without `!important`.
 */
export const lustrousThemeCssText =
  `@layer lustrous{` +
  `:root,${LIGHT}{${lightDecls}}` +
  `:root{${staticDecls}}` +
  `${DARK}{${darkDecls}}` +
  `@media ${breakpoints.mobile}{:root{${mobileTypeScaleDecls}}}` +
  `@media (prefers-color-scheme:dark){${SYSTEM}{${darkDecls}}}` +
  `.lustrous-root{background-color:var(--lustrous-color-background);color:var(--lustrous-color-on-background);font-family:var(--lustrous-font-body);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}` +
  `${typographyClasses}}`;

/** `lustrousThemeCssText` as a Lit `CSSResult`. Prefer `installLustrousTheme()` or `lustrous-theme.css`. */
export const lustrousTheme: CSSResult = unsafeCSS(lustrousThemeCssText);

/** Typography utility classes (`.lustrous-body-medium`, `.lustrous-headline-small`, …) for shadow roots. */
export const lustrousTypography: CSSResult = unsafeCSS(typographyClasses);

/** Dark-theme color declarations (no selector) for scoping dark mode inside a shadow root. */
export const lustrousDarkDeclarations: CSSResult = unsafeCSS(darkDecls);
/** Light-theme color declarations (no selector); see `lustrousDarkDeclarations`. */
export const lustrousLightDeclarations: CSSResult = unsafeCSS(lightDecls);

const installed = new WeakSet<Document | ShadowRoot>();

/**
 * Adopts the Lustrous theme stylesheet into `root` (default: `document`).
 * Idempotent. Every `lustrous-*` element calls this on connect for zero-config usage;
 * link `lustrous-theme.css` in `<head>` or call `installLustrousTheme()` at startup to avoid FOUC.
 */
export function installLustrousTheme(root: Document | ShadowRoot | undefined = globalThis.document): void {
  if (!root || installed.has(root)) return;
  installed.add(root);
  if (
    typeof Document !== "undefined" &&
    root instanceof Document &&
    root.documentElement &&
    typeof globalThis.getComputedStyle === "function"
  ) {
    const cs = globalThis.getComputedStyle(root.documentElement);
    if (
      cs.getPropertyValue("--lustrous-color-surface").trim() !== "" &&
      cs.getPropertyValue("--lustrous-space-m").trim() !== "" &&
      cs.getPropertyValue("--lustrous-elevation-level1").trim() !== ""
    ) {
      return;
    }
  }
  const sheet = lustrousTheme.styleSheet;
  if (sheet && "adoptedStyleSheets" in root) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    return;
  }
  const doc = root instanceof Document ? root : root.ownerDocument;
  const style = doc.createElement("style");
  style.dataset.lustrousTheme = "";
  style.textContent = lustrousThemeCssText;
  (root instanceof Document ? root.head : root).append(style);
}

export type LustrousThemePreference = "light" | "dark" | "system";

export interface SetLustrousThemeOptions {
  /** Element that receives `data-theme` (default: `document.documentElement`). */
  root?: HTMLElement;
  /** When set, persists the preference to `localStorage` under this key. */
  storageKey?: string;
}

/**
 * Applies a theme preference on `root` (default `<html>`). Tokens and `color-scheme`
 * update purely via CSS, so no JS re-renders are required.
 */
export function setLustrousTheme(preference: LustrousThemePreference, options: SetLustrousThemeOptions = {}): void {
  const root = options.root ?? globalThis.document?.documentElement;
  if (!root) return;
  root.dataset.theme = preference;
  if (options.storageKey) {
    try {
      globalThis.localStorage?.setItem(options.storageKey, preference);
    } catch {
      /* storage may be unavailable in sandboxed iframes or privacy modes */
    }
  }
}

/** Reads a persisted theme preference (see `setLustrousTheme({ storageKey })`). */
export function readLustrousThemePreference(
  storageKey: string,
  fallback: LustrousThemePreference = "system",
): LustrousThemePreference {
  try {
    const v = globalThis.localStorage?.getItem(storageKey);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch {
    /* ignore */
  }
  return fallback;
}

/** Resolves the effective `"light" | "dark"` theme for an element by walking up to the nearest `data-theme`. */
export function resolveLustrousTheme(el: Element | null = globalThis.document?.documentElement ?? null): "light" | "dark" {
  let node: Element | null = el;
  while (node) {
    const pref = node.getAttribute("data-theme") ?? node.getAttribute("data-lustrous-theme");
    if (pref === "light" || pref === "dark") return pref;
    if (pref === "system") break;
    node = node.parentElement ?? ((node.getRootNode() as ShadowRoot).host ?? null);
  }
  return globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Alignment and RTL mirroring styles for `renderIcon()` output (included automatically in `lustrousBase`). */
export const lustrousIconStyles = css`
  svg.lustrous-icon {
    display: inline-block;
    flex-shrink: 0;
    pointer-events: none;
    vertical-align: -0.16em;
  }
  svg.lustrous-icon-directional:dir(rtl) {
    transform: scaleX(-1);
  }
  svg.lustrous-icon-inline-end {
    transform: scaleX(-1);
  }
  svg.lustrous-icon-inline-end:dir(rtl) {
    transform: none;
  }
  :where(svg.lustrous-icon-xs) {
    width: var(--lustrous-icon-size-xs);
    height: var(--lustrous-icon-size-xs);
  }
  :where(svg.lustrous-icon-s) {
    width: var(--lustrous-icon-size-s);
    height: var(--lustrous-icon-size-s);
  }
  :where(svg.lustrous-icon-m) {
    width: var(--lustrous-icon-size-m);
    height: var(--lustrous-icon-size-m);
  }
  :where(svg.lustrous-icon-l) {
    width: var(--lustrous-icon-size-l);
    height: var(--lustrous-icon-size-l);
  }
  :where(svg.lustrous-icon-xl) {
    width: var(--lustrous-icon-size-xl);
    height: var(--lustrous-icon-size-xl);
  }
`;

/** Shared base styles included first in every `lustrous-*` component (`box-sizing`, `[hidden]`, reduced motion, icons). */
export const lustrousBase = css`
  :host {
    box-sizing: border-box;
  }
  :host([hidden]) {
    display: none !important;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      transition-duration: 0.01ms !important;
      animation-duration: 0.01ms !important;
    }
  }
  ${lustrousIconStyles}
`;

/**
 * Interactive state layer: hover / focus-visible / active overlay drawn with
 * `--lustrous-color-state-*`. Doubled selector survives later single-class `all: unset` resets.
 */
export const lustrousStateLayer = css`
  .state-layer.state-layer {
    position: relative;
    isolation: isolate;
  }
  .state-layer::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background-color: var(--lustrous-color-state-hover);
    opacity: 0;
    pointer-events: none;
    transition: opacity 150ms ease-in-out;
  }
  .state-layer:hover::after {
    opacity: 1;
  }
  .state-layer:focus-visible:not(:hover)::after {
    background-color: var(--lustrous-color-state-focus);
    opacity: 1;
  }
  .state-layer:active::after {
    background-color: var(--lustrous-color-state-pressed);
    opacity: 1;
  }
  .state-layer:disabled::after,
  .state-layer[aria-disabled="true"]::after {
    opacity: 0;
  }
  .state-layer[aria-disabled="true"]:not(:disabled):focus-visible::after {
    background-color: var(--lustrous-color-state-focus);
    opacity: 1;
  }
`;

/**
 * Lustrous focus ring: `var(--lustrous-focus-ring-width)` `var(--lustrous-focus-ring-color)` ring
 * offset by `var(--lustrous-focus-ring-offset)` (default 2.5px / 2px), shown only on `:focus-visible`,
 * using `Highlight` in `forced-colors: active`.
 */
export const lustrousFocusRing = css`
  .focus-ring {
    outline: none;
  }
  .focus-ring:focus-visible {
    outline: var(--lustrous-focus-ring-width) solid var(--lustrous-focus-ring-color);
    outline-offset: var(--lustrous-focus-ring-offset);
  }
  @media (forced-colors: active) {
    .focus-ring:focus-visible {
      outline-color: Highlight;
    }
  }
`;

/**
 * Shared 2px inset selection border for active navigation items, pill tabs, list rows,
 * menu items, and selectable surfaces (WCAG 2.2 SC 1.4.11 >= 3:1 non-text contrast without
 * layout shift or focus-ring collision). Interpolate inside a CSS rule block.
 */
export const lustrousSelectionIndicator = css`
  box-shadow: inset 0 0 0 2px var(--lustrous-color-selection-border);
`;

/**
 * Shared wrap-by-default text reflow declarations (WCAG 2.2 SC 1.4.4 / SC 1.4.10, Technique C33).
 * Interpolate inside a CSS rule block (e.g., `.label { ${lustrousTextWrap} }`) so long words,
 * URLs, and filenames wrap cleanly inside narrow flex/grid containers instead of clipping.
 */
export const lustrousTextWrap = css`
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: normal;
`;
