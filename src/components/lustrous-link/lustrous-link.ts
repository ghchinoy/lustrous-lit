import { css, html, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import {
  ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES,
  AccessibleDescriptionController,
  accessibleDescriptionStyles,
} from "../../internal/accessible-description.js";
import { resolveLinkRel, sanitizeHref } from "../../internal/url.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousFocusRing } from "../../theme/theme.js";
import { arrowOutward } from "../../icons/arrowOutward.js";
import { registerCoreLustrousIcons, renderIcon } from "../../icons/runtime.js";

registerCoreLustrousIcons({ arrowOutward });

export type LustrousLinkVariant = "primary" | "default" | "muted";
export type LustrousLinkUnderline = "always" | "hover" | "none";

/**
 * `<lustrous-link>` — Inline text link or link-styled action button.
 *
 * Renders an inline `<a>` when `href` is set, or an inline `<button type="button">` when `href` is omitted.
 * Inherits surrounding typography while providing semantic color variants, underline modes, disabled states,
 * an optional trailing `external` glyph, and the Lustrous focus ring.
 *
 * @slot - Link label text.
 * @csspart link - The native `<a>` or `<button>` element.
 * @csspart external-icon - Optional trailing external indicator wrapper.
 * @cssprop --lustrous-link-underline-color - Underline color (default `currentColor`).
 * @cssprop --lustrous-link-underline-thickness - Underline thickness (default `0.08em`).
 */
@customElement("lustrous-link")
export class LustrousLink extends LustrousElement {
  static override shadowRootOptions: ShadowRootInit = { ...LustrousElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    lustrousBase,
    accessibleDescriptionStyles,
    css`
      :host {
        display: inline;
      }
      .link {
        all: unset;
        box-sizing: border-box;
        display: inline;
        font: inherit;
        font-variation-settings: inherit;
        color: var(--lustrous-color-primary);
        cursor: pointer;
        border-radius: var(--lustrous-radius-xs);
        text-decoration-color: var(--lustrous-link-underline-color);
        text-decoration-thickness: var(--lustrous-link-underline-thickness);
        text-underline-offset: 0.22em;
        text-underline-position: auto;
        transition: color var(--lustrous-duration-short150) var(--lustrous-easing-linear);
      }
      :host([variant="primary"]) .link {
        color: var(--lustrous-color-primary);
      }
      :host([variant="default"]) .link {
        color: var(--lustrous-color-on-surface);
      }
      :host([variant="muted"]) .link {
        color: var(--lustrous-color-on-surface-variant);
      }
      :host([variant="muted"]) .link:hover:not(.disabled) {
        color: var(--lustrous-color-on-surface);
      }

      :host([underline="always"]) .link,
      :host(:not([underline])) .link {
        text-decoration-line: underline;
      }
      :host([underline="hover"]) .link {
        text-decoration-line: underline;
        text-decoration-style: dotted;
      }
      :host([underline="hover"]) .link:hover:not(.disabled),
      :host([underline="hover"]) .link:focus-visible {
        text-decoration-line: underline;
        text-decoration-style: solid;
      }
      :host([underline="none"]) .link {
        text-decoration-line: none;
      }
      :host([underline="none"]) .link:hover:not(.disabled),
      :host([underline="none"]) .link:focus-visible {
        text-decoration-line: underline;
      }

      :host([disabled]) .link,
      .link.disabled {
        color: var(--lustrous-color-state-disabled-label);
        cursor: default;
        pointer-events: none;
        text-decoration-line: none;
      }

      .external-icon {
        display: inline-flex;
        margin-inline-start: 0.2em;
        vertical-align: -0.12em;
      }
      .external-icon svg.lustrous-icon {
        vertical-align: 0;
      }

      @media (forced-colors: active) {
        .link,
        :host([variant="primary"]) .link,
        :host([variant="default"]) .link,
        :host([variant="muted"]) .link,
        :host([variant="muted"]) .link:hover:not(.disabled) {
          color: LinkText;
          text-decoration-color: LinkText;
        }
        :host([underline="none"]) .link:not(.disabled) {
          text-decoration-line: underline;
        }
        :host([disabled]) .link,
        .link.disabled {
          color: GrayText;
          text-decoration-color: GrayText;
        }
      }
    `,
    lustrousFocusRing,
  ];

  /** Destination URL. When omitted, renders a `<button type="button">`. */
  @property({ reflect: true }) href?: string;
  @property({ reflect: true }) target?: string;
  @property({ reflect: true }) rel?: string;
  @property({ reflect: true }) download?: string;
  /** Color treatment. @default "primary" */
  @property({ reflect: true }) variant: LustrousLinkVariant = "primary";
  /**
   * Text underline behavior. Use `"always"` (default) or `"hover"` for inline links in prose;
   * reserve `"none"` strictly for standalone navigation lists (WCAG 2.2 SC 1.4.1 / G182).
   * @default "always"
   */
  @property({ reflect: true }) underline: LustrousLinkUnderline = "always";
  /** Disables navigation and click activation. @default false */
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Appends a trailing external-link indicator icon. @default false */
  @property({ type: Boolean, reflect: true }) external = false;

  private readonly a11yDesc = new AccessibleDescriptionController(this);

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, "aria-label", "aria-current", ...ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    this.a11yDesc.handleAttributeChange(name);
    if (name === "aria-label" || name === "aria-current") this.requestUpdate();
  }

  private handleClick(e: MouseEvent) {
    if (this.disabled) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }

  protected override render() {
    const cls = ["link", "focus-ring", this.disabled ? "disabled" : ""].filter(Boolean).join(" ");
    const label = this.getAttribute("aria-label") || nothing;
    const describedBy = this.a11yDesc.resolveAriaDescribedBy() ?? nothing;
    const descSpan = this.a11yDesc.renderDescription();
    const content = html`<slot></slot>${this.external
      ? html`<span part="external-icon" class="external-icon">${renderIcon("arrowOutward", 14)}</span>`
      : nothing}`;

    if (this.href !== undefined) {
      return html`<a
          part="link"
          class=${cls}
          href=${ifDefined(this.disabled ? undefined : sanitizeHref(this.href))}
          target=${ifDefined(this.target)}
          rel=${ifDefined(resolveLinkRel(this.target, this.rel))}
          download=${ifDefined(this.download)}
          role=${this.disabled ? "link" : nothing}
          aria-disabled=${this.disabled ? "true" : nothing}
          aria-label=${label}
          aria-describedby=${describedBy}
          aria-current=${this.getAttribute("aria-current") || nothing}
          tabindex=${this.disabled ? "-1" : nothing}
          @click=${this.handleClick}
          >${content}</a
        >${descSpan}`;
    }

    return html`<button
        part="link"
        class=${cls}
        type="button"
        ?disabled=${this.disabled}
        aria-label=${label}
        aria-describedby=${describedBy}
        @click=${this.handleClick}
      >
        ${content}</button
      >${descSpan}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-link": LustrousLink;
  }
}
