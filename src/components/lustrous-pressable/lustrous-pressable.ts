import { css, html, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import {
  ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES,
  AccessibleDescriptionController,
  accessibleDescriptionStyles,
} from "../../internal/accessible-description.js";
import { spacingRules, toCss } from "../../internal/style-gen.js";
import { resolveLinkRel, sanitizeHref } from "../../internal/url.js";
import { lustrousFocusRing, lustrousStateLayer } from "../../theme/theme.js";
import { LustrousBox, lustrousBoxStyles } from "../lustrous-box/lustrous-box.js";

const defaultTrue = {
  fromAttribute: (v: string | null) => v !== "false",
  toAttribute: (v: boolean) => (v ? null : "false"),
};

/**
 * `<lustrous-pressable>` — Interactive surface primitive for clickable cards, option tiles,
 * and custom rows with the Lustrous state layer and focus ring.
 *
 * Accepts all `<lustrous-box>` surface attributes (`background`, `border`, `border-radius`,
 * `width`, `shadow`, …) on the outer host while applying `padding*` inside `.inner` so the
 * entire surface area is interactive.
 *
 * Renders an inner `<button type="button">`, or an `<a>` when `href` is set.
 *
 * @slot - Content of the interactive surface.
 * @csspart inner - The native `<button>` or `<a>` control.
 */
@customElement("lustrous-pressable")
export class LustrousPressable extends LustrousBox {
  static override shadowRootOptions: ShadowRootInit = { ...LustrousBox.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    ...lustrousBoxStyles,
    accessibleDescriptionStyles,
    lustrousFocusRing,
    lustrousStateLayer,
    css`
      :host {
        position: relative;
        padding: 0 !important;
      }
      .inner {
        all: unset;
        box-sizing: border-box;
        position: relative;
        isolation: isolate;
        display: block;
        width: 100%;
        height: 100%;
        border-radius: inherit;
        color: inherit;
        text-align: inherit;
        text-decoration: none;
        cursor: pointer;
      }
      :host([selected]) {
        background-color: light-dark(var(--lustrous-color-surface-dim), var(--lustrous-color-surface-container-high));
        box-shadow: inset 0 0 0 2px var(--lustrous-color-primary);
      }
      :host([disabled]),
      :host([aria-disabled="true"]) {
        opacity: 0.38;
      }
      :host([disabled]) .inner {
        cursor: default;
        pointer-events: none;
      }
      :host([aria-disabled="true"]:not([disabled])) .inner {
        cursor: default;
      }
      :host([aria-disabled="true"]:not([disabled])) .inner:focus-visible::after {
        background-color: var(--lustrous-color-state-focus);
        opacity: 1;
      }
      :host(:is([background="code"], [background="surface-inverted"])) .inner.focus-ring:focus-visible {
        outline-color: var(--lustrous-color-on-surface);
      }
      @media (forced-colors: active) {
        :host(:is([background="code"], [background="surface-inverted"])) .inner.focus-ring:focus-visible {
          outline-color: Highlight;
        }
        :host([selected]) {
          border: 1px solid Highlight;
        }
        :host([disabled]),
        :host([aria-disabled="true"]) {
          opacity: 1;
          color: GrayText;
        }
      }
    `,
    toCss(spacingRules("padding", ".inner")),
  ];

  /** Disables pointer and keyboard interaction. */
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Visual selected highlight (`surface-dim` / `surface-container-high` background). */
  @property({ type: Boolean, reflect: true }) selected = false;
  /** Keeps the inner control in the tab order with a focus ring (`focusable="false"` removes both). @default true */
  @property({ reflect: true, converter: defaultTrue }) focusable = true;
  /** Renders the inner control as an `<a>` link when set. */
  @property({ reflect: true }) href?: string;
  @property({ reflect: true }) target?: string;
  @property({ reflect: true }) rel?: string;
  @property({ reflect: true }) download?: string;

  private readonly a11yDesc = new AccessibleDescriptionController(this);

  static override get observedAttributes(): string[] {
    return [
      ...super.observedAttributes,
      "aria-label",
      "aria-current",
      "aria-disabled",
      "aria-expanded",
      "aria-pressed",
      ...ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES,
    ];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    this.a11yDesc.handleAttributeChange(name);
    if (
      name === "aria-label" ||
      name === "aria-current" ||
      name === "aria-disabled" ||
      name === "aria-expanded" ||
      name === "aria-pressed"
    ) {
      this.requestUpdate();
    }
  }

  private get isAriaDisabled(): boolean {
    return this.getAttribute("aria-disabled") === "true";
  }

  private handleClick(e: MouseEvent) {
    if (this.disabled) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (this.isAriaDisabled) {
      e.preventDefault();
    }
  }

  protected override render() {
    const cls = ["inner", "state-layer", this.focusable ? "focus-ring" : ""].filter(Boolean).join(" ");
    const label = this.getAttribute("aria-label") || nothing;
    const current = this.getAttribute("aria-current") || nothing;
    const ariaExpanded = this.getAttribute("aria-expanded") ?? nothing;
    const hostPressed = this.getAttribute("aria-pressed");
    const ariaPressed = hostPressed !== null ? hostPressed : this.selected ? "true" : nothing;
    const ariaDisabled = this.disabled || this.isAriaDisabled ? "true" : (this.getAttribute("aria-disabled") ?? nothing);
    const tabindex = this.focusable ? nothing : "-1";
    const describedBy = this.a11yDesc.resolveAriaDescribedBy() ?? nothing;
    const descSpan = this.a11yDesc.renderDescription();

    if (this.href) {
      return html`<a
          part="inner"
          class=${cls}
          href=${ifDefined(this.disabled ? undefined : sanitizeHref(this.href))}
          target=${ifDefined(this.target)}
          rel=${ifDefined(resolveLinkRel(this.target, this.rel))}
          download=${ifDefined(this.download)}
          role=${this.disabled ? "link" : nothing}
          aria-disabled=${ariaDisabled}
          aria-label=${label}
          aria-describedby=${describedBy}
          aria-current=${current}
          tabindex=${this.disabled ? "-1" : tabindex}
          @click=${this.handleClick}
          ><slot></slot
        ></a>${descSpan}`;
    }

    return html`<button
        part="inner"
        class=${cls}
        type="button"
        ?disabled=${this.disabled}
        aria-disabled=${this.disabled ? (this.isAriaDisabled ? "true" : nothing) : (this.getAttribute("aria-disabled") ?? nothing)}
        aria-label=${label}
        aria-describedby=${describedBy}
        aria-current=${current}
        aria-expanded=${ariaExpanded}
        aria-pressed=${ariaPressed}
        tabindex=${tabindex}
        @click=${this.handleClick}
      >
        <slot></slot></button
      >${descSpan}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-pressable": LustrousPressable;
  }
}
