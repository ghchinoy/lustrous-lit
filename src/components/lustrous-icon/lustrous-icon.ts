import { css, html } from "lit";
import { customElement, property } from "lit/decorators.js";
import { bolt } from "../../icons/bolt.js";
import {
  lustrousIconStyles,
  lustrousIconToneStyles,
  registerCoreLustrousIcons,
  renderIcon,
  type LustrousIconName,
  type LustrousIconSize,
  type LustrousIconTone,
} from "../../icons/runtime.js";
import { LustrousElement } from "../../theme/lustrous-element.js";

registerCoreLustrousIcons({ bolt });

/**
 * Augmentable interface for application-registered custom icons:
 * ```ts
 * declare module "@ghchinoy/lustrous-lit/components/lustrous-icon" {
 *   interface LustrousCustomIconMap {
 *     webhook: true;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LustrousCustomIconMap {}

export {
  clearCustomLustrousIcons,
  isInlineEndIcon,
  LUSTROUS_DIRECTIONAL_ICONS,
  LUSTROUS_INLINE_END_ICONS,
  lustrousIconStyles,
  lustrousIconToneStyles,
  registerLustrousIcons,
  renderIcon,
  type LustrousCoreIconName,
  type LustrousCustomIconDefinition,
  type LustrousIconDefinition,
  type LustrousIconName,
  type LustrousIconSize,
  type LustrousIconTone,
} from "../../icons/runtime.js";
export { LUSTROUS_FILLED_ICON_NAMES, LUSTROUS_ICON_NAMES } from "../../icons/names.js";

/**
 * `<lustrous-icon>` — Monochrome vector icon element. Inherits `currentColor`,
 * scales stroke weight by size, mirrors directional icons in RTL, and supports
 * custom icons registered via `registerLustrousIcons()`.
 */
@customElement("lustrous-icon")
export class LustrousIcon extends LustrousElement {
  static override styles = [
    lustrousIconStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: inherit;
        line-height: 0;
        flex-shrink: 0;
        pointer-events: none;
      }
      svg.lustrous-icon {
        vertical-align: 0;
      }
    `,
    lustrousIconToneStyles,
  ];

  @property({ reflect: true }) name: LustrousIconName = "bolt";
  @property({ reflect: true }) tone?: LustrousIconTone;
  @property({ type: Boolean, reflect: true }) muted = false;
  @property({ reflect: true }) size: LustrousIconSize = "s";
  /** Render the filled SVG override when available in `LUSTROUS_FILLED_ICON_NAMES`; unmapped icons fall back to stroked paths. */
  @property({ type: Boolean, reflect: true }) filled = false;
  @property() label = "";

  protected override render() {
    return html`${renderIcon(this.name, this.size, this.label || undefined, this.filled)}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-icon": LustrousIcon;
  }
}
