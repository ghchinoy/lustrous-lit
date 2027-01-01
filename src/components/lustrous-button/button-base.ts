import { css, html, nothing, type TemplateResult } from "lit";
import { property } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import {
  ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES,
  AccessibleDescriptionController,
} from "../../internal/accessible-description.js";
import { lustrousSrOnly } from "../../internal/a11y.js";
import { resolveLinkRel, sanitizeHref } from "../../internal/url.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase, lustrousFocusRing, lustrousStateLayer, lustrousType } from "../../theme/theme.js";
import { lustrousChevronStyles } from "../lustrous-chevron-icon/lustrous-chevron-icon.js";

export type LustrousButtonVariant =
  | "primary"
  | "accent"
  | "tonal"
  | "bright"
  | "outline"
  | "on-surface"
  | "on-surface-variant"
  | "translucent";
export type LustrousButtonSize = "m" | "s" | "xs";
export type LustrousButtonShape = "rounded" | "pill";

/** Shared styles for button-like elements (`lustrous-button`, `lustrous-icon-button`, togglable buttons). */
export const lustrousButtonStyles = [
  lustrousBase,
  lustrousFocusRing,
  lustrousStateLayer,
  lustrousSrOnly,
  css`
    :host {
      display: inline-flex;
      vertical-align: middle;
    }
    .btn {
      all: unset;
      box-sizing: border-box;
      position: relative;
      isolation: isolate;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--lustrous-space-s);
      width: 100%;
      min-width: 0;
      border-radius: var(--lustrous-radius-m);
      cursor: pointer;
      user-select: none;
      white-space: nowrap;
      text-decoration: none;
      transition:
        border-radius 180ms ease,
        box-shadow 180ms ease,
        background-color 180ms ease,
        border-color 180ms ease,
        color 180ms ease;
      ${lustrousType("body-medium-emphasized")}
    }
    .btn ::slotted(*) {
      min-width: 0;
    }
    .shape-pill {
      border-radius: var(--lustrous-radius-full);
    }

    .variant-primary {
      --lustrous-text-muted: color-mix(in srgb, var(--lustrous-color-on-primary) 80%, transparent);
      background-color: var(--lustrous-color-primary);
      color: var(--lustrous-color-on-primary);
    }
    .variant-accent {
      --lustrous-text-muted: var(--lustrous-button-accent-muted-foreground);
      background-color: var(--lustrous-button-accent-background);
      color: var(--lustrous-button-accent-foreground);
    }
    .variant-tonal {
      --lustrous-text-muted: var(--lustrous-color-on-surface-variant);
      background-color: var(--lustrous-surface-control);
      color: var(--lustrous-color-on-surface);
    }
    .variant-outline {
      --lustrous-text-muted: var(--lustrous-color-on-surface-variant);
      background-color: transparent;
      border: 1px solid var(--lustrous-color-outline);
      color: var(--lustrous-color-on-surface);
    }
    .variant-bright {
      --lustrous-text-muted: var(--lustrous-color-on-surface-variant);
      background-color: var(--lustrous-color-surface-bright);
      color: var(--lustrous-color-on-surface);
      box-shadow: var(--lustrous-elevation-level1);
    }
    .variant-on-surface {
      background-color: transparent;
      color: inherit;
    }
    .variant-on-surface-variant {
      background-color: transparent;
      color: var(--lustrous-color-on-surface-variant);
    }
    .variant-translucent {
      --lustrous-text-muted: var(--lustrous-color-on-surface-variant);
      background-color: color-mix(in srgb, var(--lustrous-color-surface) 65%, transparent);
      color: var(--lustrous-color-on-surface);
      backdrop-filter: blur(32px);
    }

    .btn.selected {
      background-color: var(--lustrous-color-accent-container);
      color: var(--lustrous-color-on-accent-container);
      box-shadow: inset 0 0 0 2px var(--lustrous-color-selection-border);
    }

    .btn.muted:not(.disabled):not(.aria-disabled) {
      color: var(--lustrous-text-muted);
    }

    .btn:is(.disabled, .aria-disabled) {
      --lustrous-text-muted: var(--lustrous-color-state-disabled-label);
      cursor: default;
      color: var(--lustrous-color-state-disabled-label);
      box-shadow: none;
    }
    .btn.disabled {
      pointer-events: none;
    }
    .btn.aria-disabled:not(:disabled):focus-visible::after {
      background-color: var(--lustrous-color-state-focus);
      opacity: 1;
    }
    .btn:is(.disabled, .aria-disabled):is(.variant-primary, .variant-accent, .variant-tonal, .variant-bright, .selected) {
      background-color: var(--lustrous-color-state-disabled);
    }
    .btn:is(.disabled, .aria-disabled).variant-outline {
      border-color: var(--lustrous-color-state-disabled);
    }

    @media (forced-colors: active) {
      .btn::before {
        content: "";
        position: absolute;
        inset: 0;
        border: 1px solid currentColor;
        border-radius: inherit;
        pointer-events: none;
      }
      .btn.selected {
        background-color: Highlight;
        color: HighlightText;
        forced-color-adjust: none;
      }
      .btn.selected::before {
        border-color: Highlight;
      }
      .btn:is(.disabled, .aria-disabled),
      .btn:is(.disabled, .aria-disabled).selected {
        background-color: Canvas;
        color: GrayText;
      }
      .btn:is(.disabled, .aria-disabled)::before {
        border-color: GrayText;
      }
    }
  `,
  lustrousChevronStyles,
];

const FORWARDED_ARIA = ["aria-label", "aria-expanded", "aria-haspopup", "aria-disabled"] as const;

/**
 * Base class for `lustrous-button`, `lustrous-icon-button`, and togglable variants:
 * form association (`type="submit" | "reset"`), link mode (`href`), ARIA forwarding, and focus delegation.
 */
export class LustrousButtonBase extends LustrousElement {
  static formAssociated = true;
  static override shadowRootOptions: ShadowRootInit = { ...LustrousElement.shadowRootOptions, delegatesFocus: true };

  @property({ type: Boolean, reflect: true }) disabled = false;
  @property({ reflect: true }) type: "button" | "submit" | "reset" = "button";
  /** Optional external `<form id="...">` target for `type="submit"` or `type="reset"` across Shadow DOM boundaries. */
  @property({ attribute: "form", reflect: true }) formId?: string;
  @property({ reflect: true }) name?: string;
  @property({ reflect: true }) value?: string;
  @property({ reflect: true }) href?: string;
  @property({ reflect: true }) target?: string;
  @property({ reflect: true }) rel?: string;
  @property({ reflect: true }) download?: string;
  @property({
    reflect: true,
    converter: {
      fromAttribute: (v: string | null) => (v === null ? undefined : v !== "false"),
      toAttribute: (v: boolean | undefined) => (v === undefined ? null : v ? "" : "false"),
    },
  })
  expanded?: boolean;
  /** Accessible description forwarded to the inner focusable control via a shadow-local `aria-describedby` span. */
  @property({ attribute: "aria-description", reflect: true })
  override ariaDescription: string | null = null;

  protected readonly internals: ElementInternals | undefined =
    typeof this.attachInternals === "function" ? this.attachInternals() : undefined;
  private readonly a11yDesc = new AccessibleDescriptionController(this, "btn-desc");

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...FORWARDED_ARIA, ...ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES];
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    this.a11yDesc.handleAttributeChange(name);
    if ((FORWARDED_ARIA as readonly string[]).includes(name)) this.requestUpdate();
  }

  protected get label(): string | null {
    return this.getAttribute("aria-label");
  }

  /** Whether the host carries `aria-disabled="true"` (visually disabled yet focusable and hoverable). */
  protected get isAriaDisabled(): boolean {
    return this.getAttribute("aria-disabled") === "true";
  }

  /** Whether the control is disabled natively or via `aria-disabled="true"`. */
  protected get isVisuallyDisabled(): boolean {
    return this.disabled || this.isAriaDisabled;
  }

  get form(): HTMLFormElement | null {
    if (this.formId) {
      const root = this.getRootNode() as Document | ShadowRoot;
      const byId =
        root?.getElementById?.(this.formId) ??
        (typeof document !== "undefined" ? document.getElementById(this.formId) : null);
      return byId instanceof HTMLFormElement ? byId : null;
    }
    return this.internals?.form ?? null;
  }

  protected isBusy(): boolean {
    return false;
  }

  protected activate(_e: MouseEvent): void {
    const form = this.form;
    if (!form || this.href) return;
    if (this.type === "submit") {
      if (this.name) this.internals?.setFormValue(this.value ?? "");
      form.requestSubmit();
    } else if (this.type === "reset") {
      form.reset();
    }
  }

  private handleClick(e: MouseEvent) {
    if (this.disabled || this.isBusy()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (this.isAriaDisabled) {
      e.preventDefault();
      return;
    }
    this.activate(e);
  }

  protected buttonAriaPressed(): string | undefined {
    return undefined;
  }

  /** Extra shadow-local IDs for the inner control's `aria-describedby` (merged with `aria-description`). */
  protected buttonAriaDescribedBy(): string | undefined {
    return undefined;
  }

  /** Optional shadow-local `sr-only` description elements rendered outside the inner button/link. */
  protected renderExtraDescriptions(): TemplateResult | typeof nothing {
    return nothing;
  }

  protected renderControl(classes: string, content: TemplateResult): TemplateResult {
    const disabledCls = this.disabled ? "disabled" : this.isAriaDisabled ? "aria-disabled" : "";
    const cls = `btn focus-ring state-layer ${classes} ${disabledCls}`;
    const descSpan = this.a11yDesc.renderDescription();
    const extraDescs = this.renderExtraDescriptions();
    const describedBy = this.a11yDesc.resolveAriaDescribedBy([this.buttonAriaDescribedBy()]) ?? nothing;
    if (this.href) {
      return html`<a
          part="button"
          class=${cls}
          href=${ifDefined(this.disabled ? undefined : sanitizeHref(this.href))}
          target=${ifDefined(this.target)}
          rel=${ifDefined(resolveLinkRel(this.target, this.rel))}
          download=${ifDefined(this.download)}
          role=${this.disabled ? "link" : nothing}
          aria-disabled=${this.disabled || this.isAriaDisabled ? "true" : (this.getAttribute("aria-disabled") ?? nothing)}
          aria-label=${this.label || nothing}
          aria-describedby=${describedBy}
          tabindex=${this.disabled ? "-1" : nothing}
          @click=${this.handleClick}
          >${content}</a
        >${descSpan}${extraDescs}`;
    }
    return html`<button
        part="button"
        class=${cls}
        type="button"
        ?disabled=${this.disabled}
        aria-disabled=${this.disabled ? (this.isAriaDisabled ? "true" : nothing) : (this.getAttribute("aria-disabled") ?? nothing)}
        aria-busy=${this.isBusy() ? "true" : nothing}
        aria-label=${this.label || nothing}
        aria-describedby=${describedBy}
        aria-pressed=${ifDefined(this.buttonAriaPressed())}
        aria-expanded=${ifDefined(
          this.expanded !== undefined ? String(this.expanded) : (this.getAttribute("aria-expanded") ?? undefined),
        )}
        aria-haspopup=${ifDefined(this.getAttribute("aria-haspopup") ?? undefined)}
        @click=${this.handleClick}
      >
        ${content}</button
      >${descSpan}${extraDescs}`;
  }
}
