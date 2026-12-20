import { css, nothing, svg, type SVGTemplateResult } from "lit";
import type { LustrousCustomIconMap } from "../components/lustrous-icon/lustrous-icon.js";
import { lustrousIconStyles } from "../theme/theme.js";
import { iconSizes, iconStrokes, type LustrousIconSize } from "../theme/tokens.js";
import type { LustrousCoreIconName } from "./names.js";

export { lustrousIconStyles } from "../theme/theme.js";
export type { LustrousIconSize } from "../theme/tokens.js";
export type { LustrousCoreIconName } from "./names.js";
export type { LustrousCustomIconMap };

function nearestSize(px: number): LustrousIconSize {
  let best: LustrousIconSize = "s";
  for (const k of Object.keys(iconSizes) as LustrousIconSize[]) {
    if (Math.abs(iconSizes[k] - px) < Math.abs(iconSizes[best] - px)) best = k;
  }
  return best;
}

export type LustrousIconName = LustrousCoreIconName | Extract<keyof LustrousCustomIconMap, string> | (string & {});

export interface LustrousCustomIconDefinition {
  /** Inner SVG shape primitives on a `0 0 24 24` viewBox (drawn with `currentColor` stroke unless overridden). */
  readonly paths: SVGTemplateResult;
  /** Optional filled SVG shape primitives rendered when `filled` is enabled. */
  readonly filledPaths?: SVGTemplateResult;
  /** Whether the icon should mirror horizontally in `dir="rtl"`. @default false */
  readonly directional?: boolean;
  /** Whether the icon is drawn for inline-start and mirrored in LTR (unmirrored in RTL). @default false */
  readonly inlineEnd?: boolean;
}

export type LustrousIconDefinition = LustrousCustomIconDefinition;

export interface LustrousIconOptions {
  readonly filledPaths?: () => SVGTemplateResult;
  readonly directional?: boolean;
  readonly inlineEnd?: boolean;
}

/**
 * Pure helper for defining tree-shakeable icon modules with lazy `SVGTemplateResult` getters.
 */
export function defineLustrousIcon(
  renderPaths: () => SVGTemplateResult,
  options?: LustrousIconOptions,
): LustrousCustomIconDefinition {
  const def: {
    readonly paths: SVGTemplateResult;
    filledPaths?: SVGTemplateResult;
    directional?: boolean;
    inlineEnd?: boolean;
  } = {
    get paths() {
      return renderPaths();
    },
  };
  if (options?.filledPaths) {
    Object.defineProperty(def, "filledPaths", {
      enumerable: true,
      get: options.filledPaths,
    });
  }
  if (options?.directional) {
    def.directional = true;
  }
  if (options?.inlineEnd) {
    def.inlineEnd = true;
  }
  return def;
}

const coreIcons = new Map<string, LustrousCustomIconDefinition>();
const customIcons = new Map<string, LustrousCustomIconDefinition>();

/**
 * Internal helper used by Lustrous components and the full-catalog entry to register
 * built-in core icon definitions without affecting `clearCustomLustrousIcons()`.
 */
export function registerCoreLustrousIcons(icons: Readonly<Record<string, LustrousCustomIconDefinition>>): void {
  for (const [name, def] of Object.entries(icons)) {
    coreIcons.set(name, def);
  }
}

/**
 * Registers custom or tree-shaken core icons into the Lustrous runtime icon registry
 * so they work seamlessly in `<lustrous-icon>`, `renderIcon()`, `<lustrous-button icon="...">`,
 * `<lustrous-sidebar-item icon="...">`, and all other Lustrous components.
 */
export function registerLustrousIcons(icons: Readonly<Record<string, LustrousCustomIconDefinition>>): void {
  for (const [name, def] of Object.entries(icons)) {
    customIcons.set(name, def);
  }
}

/** Clears custom registered icons (intended for unit tests). */
export function clearCustomLustrousIcons(): void {
  customIcons.clear();
}

/** Icons that point in the reading direction and mirror automatically in RTL. */
export const LUSTROUS_DIRECTIONAL_ICONS: ReadonlySet<string> = /* @__PURE__ */ new Set<string>([
  "arrowForward",
  "arrowBack",
  "backspace",
  "chevronLeft",
  "chevronRight",
  "chevronRightAlt",
  "arrowForwardIos",
  "formatListBulleted",
  "subdirectoryArrowRight",
  "sideNav",
  "send",
  "redo",
  "undo",
]);

/**
 * Icons drawn for the inline-start edge that represent the inline-end edge:
 * mirrored horizontally in LTR and left unmirrored in RTL.
 */
export const LUSTROUS_INLINE_END_ICONS: ReadonlySet<string> = /* @__PURE__ */ new Set<string>(["collapseEnd"]);

/** Returns whether an icon is mirrored horizontally in LTR and left unmirrored in RTL. */
export function isInlineEndIcon(name: string): boolean {
  const custom = customIcons.get(name);
  if (custom) return custom.inlineEnd === true;
  return LUSTROUS_INLINE_END_ICONS.has(name);
}

function isDirectional(name: string): boolean {
  const custom = customIcons.get(name);
  if (custom) return custom.directional === true;
  return LUSTROUS_DIRECTIONAL_ICONS.has(name);
}

const renderFallbackPaths = (): SVGTemplateResult => svg`<circle cx="12" cy="12" r="8" />`;

/**
 * Renders an inline `<svg class="lustrous-icon">` with no wrapper element.
 * Decorative (`aria-hidden="true"`) unless `label` is provided (`role="img"`).
 * When `filled` is true, icons with filled artwork render filled paths
 * and all others fall back cleanly to stroked paths.
 */
export function renderIcon(
  name: LustrousIconName,
  size: LustrousIconSize | number = "s",
  label?: string,
  filled = false,
): SVGTemplateResult {
  const px = typeof size === "number" ? size : iconSizes[size];
  const stroke = iconStrokes[typeof size === "number" ? nearestSize(size) : size];
  const def = customIcons.get(name) ?? coreIcons.get(name);
  const filledPaths = filled ? def?.filledPaths : undefined;
  const classes = ["lustrous-icon"];
  if (typeof size === "string" && Object.hasOwn(iconSizes, size)) classes.push(`lustrous-icon-${size}`);
  if (isDirectional(name)) classes.push("lustrous-icon-directional");
  else if (isInlineEndIcon(name)) classes.push("lustrous-icon-inline-end");
  if (filledPaths) classes.push("lustrous-icon-filled");
  return svg`
    <svg
      class=${classes.join(" ")}
      width=${px}
      height=${px}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width=${stroke}
      stroke-linecap="round"
      stroke-linejoin="round"
      role=${label ? "img" : nothing}
      aria-label=${label || nothing}
      aria-hidden=${label ? nothing : "true"}
    >
      ${filledPaths ?? def?.paths ?? renderFallbackPaths()}
    </svg>
  `;
}

export type LustrousIconTone = "default" | "error" | "positive" | "warning" | "primary" | "tertiary";

/** Shared `:host([tone])` / `:host([muted])` rules for `lustrous-icon`, `lustrous-chevron-icon`, and `lustrous-spinner`. */
export const lustrousIconToneStyles = /* @__PURE__ */ css`
  :host([muted]) {
    color: var(--lustrous-text-muted);
  }
  :host([tone="error"]) {
    color: var(--lustrous-color-error);
  }
  :host([tone="positive"]) {
    color: var(--lustrous-color-positive);
  }
  :host([tone="warning"]) {
    color: var(--lustrous-color-warning);
  }
  :host([tone="primary"]) {
    color: var(--lustrous-color-primary);
  }
  :host([tone="tertiary"]) {
    color: var(--lustrous-color-tertiary);
  }
`;
