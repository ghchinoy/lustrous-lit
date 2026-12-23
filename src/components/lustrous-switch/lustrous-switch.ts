import { css, html, isServer, nothing, type PropertyValues } from "lit";
import { customElement, property, query } from "lit/decorators.js";
import { formAriaStyles } from "../../internal/form-aria.js";
import { lustrousBase, lustrousType } from "../../theme/theme.js";
import { LustrousCheckBase } from "../lustrous-checkbox/check-base.js";
import { renderIcon, type LustrousIconName } from "../../icons/runtime.js";

export type LustrousSwitchSize = "m" | "s";

/**
 * `<lustrous-switch>` — Form-associated binary toggle control (`role="switch"`).
 *
 * - Sizes: `m` (52×32, default) and `s` (32×20), both maintaining a minimum 44×44px touch target.
 * - Optional `icon` and `off-icon` thumb glyphs (rendered at size `m`).
 * - Set `decorative` to render a non-interactive `aria-hidden="true"` `<span>` track for composite
 *   controls (excluded from form submission, constraint validation, and focus management).
 * - Supports slotted label rows with `supporting-text`, standalone usage via `aria-label`,
 *   `<fieldset disabled>`, form reset, and `forced-colors: active`.
 *
 * @slot - Optional visible label text.
 * @fires lustrous-change - `CustomEvent<{ checked: boolean }>` after user interaction.
 * @fires change - Native-style `change` event (bubbles).
 * @csspart track - The switch `<button role="switch">` track (or `aria-hidden` `<span>` when `decorative` is set).
 * @csspart thumb - The sliding thumb indicator.
 * @csspart label - The slotted label and supporting-text container.
 */
@customElement("lustrous-switch")
export class LustrousSwitch extends LustrousCheckBase {
  static override styles = [
    lustrousBase,
    formAriaStyles,
    css`
      :host {
        display: inline-flex;
        vertical-align: middle;
        -webkit-tap-highlight-color: transparent;
      }
      :host([decorative]) {
        pointer-events: none;
      }
      :host([data-has-label]) {
        display: flex;
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--lustrous-space-l);
        width: 100%;
        min-height: 44px;
      }
      .text {
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-width: 0;
        cursor: pointer;
        color: var(--lustrous-color-on-surface);
        ${lustrousType("body-medium")}
      }
      .supporting {
        color: var(--lustrous-color-on-surface-variant);
        ${lustrousType("body-small")}
      }
      .error-text {
        color: var(--lustrous-color-error);
        ${lustrousType("body-small")}
      }
      .standalone-error {
        display: inline-flex;
        flex-direction: column;
        align-items: flex-start;
        gap: var(--lustrous-space-xs);
      }

      .track {
        all: unset;
        box-sizing: border-box;
        position: relative;
        display: inline-flex;
        flex-shrink: 0;
        width: var(--_w);
        height: var(--_h);
        border: 2px solid var(--lustrous-color-outline);
        border-radius: var(--lustrous-radius-full);
        background-color: var(--lustrous-color-surface-dim);
        color: var(--lustrous-color-on-surface);
        cursor: pointer;
        transition:
          background-color 180ms cubic-bezier(0.2, 0, 0, 1),
          border-color 180ms cubic-bezier(0.2, 0, 0, 1);
      }
      /* Enforce minimum 44×44px interactive touch target across all sizes. */
      .track::after {
        content: "";
        position: absolute;
        top: 50%;
        left: 50%;
        width: 100%;
        height: 100%;
        min-width: 44px;
        min-height: 44px;
        transform: translate(-50%, -50%);
      }
      .track.decorative {
        cursor: inherit;
        pointer-events: none;
      }
      .track.decorative::after {
        content: none;
      }
      .size-m {
        --_w: 52px;
        --_h: 32px;
        --_layer: 40px;
        --_shift: 20px;
        --_thumb: 16px;
        --_thumb-on: 24px;
      }
      .size-s {
        --_w: 32px;
        --_h: 20px;
        --_layer: 28px;
        --_shift: 12px;
        --_thumb: 12px;
        --_thumb-on: 16px;
      }
      .track.checked {
        border-color: transparent;
        background-color: var(--lustrous-color-accent);
      }

      .layer {
        position: absolute;
        top: 50%;
        inset-inline-start: -6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--_layer);
        height: var(--_layer);
        border-radius: var(--lustrous-radius-full);
        transform: translateY(-50%) translateX(0);
        transition:
          transform 180ms cubic-bezier(0.2, 0, 0, 1),
          background-color 150ms ease;
        pointer-events: none;
      }
      .track.checked .layer {
        transform: translateY(-50%) translateX(var(--_shift));
      }
      .track.checked:dir(rtl) .layer {
        transform: translateY(-50%) translateX(calc(-1 * var(--_shift)));
      }
      .track:not(.decorative):not(.disabled):focus-visible:not(:hover):not(:active) .layer {
        background-color: var(--lustrous-color-state-focus);
      }
      .track:not(.decorative):not(.disabled):hover .layer {
        background-color: var(--lustrous-color-state-hover);
      }
      .track:not(.decorative):not(.disabled):active .layer {
        background-color: var(--lustrous-color-state-pressed);
      }

      .thumb {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        width: var(--_thumb);
        height: var(--_thumb);
        border-radius: var(--lustrous-radius-full);
        background-color: var(--lustrous-color-on-surface-variant);
        color: var(--lustrous-color-surface);
        transition:
          width 180ms cubic-bezier(0.2, 0, 0, 1),
          height 180ms cubic-bezier(0.2, 0, 0, 1),
          background-color 180ms cubic-bezier(0.2, 0, 0, 1),
          color 180ms cubic-bezier(0.2, 0, 0, 1);
      }
      .thumb.large {
        width: var(--_thumb-on);
        height: var(--_thumb-on);
      }
      .track.checked .thumb {
        background-color: var(--lustrous-color-on-accent);
        color: var(--lustrous-color-accent);
      }

      /* Focus ring: ring width + offset, plus 2px compensation for the track border. */
      .track::before {
        content: "";
        position: absolute;
        inset: calc(-1 * (var(--lustrous-focus-ring-width) + var(--lustrous-focus-ring-offset)) - 2px);
        border: var(--lustrous-focus-ring-width) solid var(--lustrous-color-on-surface);
        border-radius: inherit;
        opacity: 0;
        pointer-events: none;
        transition: opacity 150ms ease-in-out;
      }
      .track:focus-visible::before {
        opacity: 1;
      }

      .track.disabled {
        cursor: default;
        border-color: var(--lustrous-color-state-disabled);
        background-color: transparent;
      }
      .track.disabled .layer {
        background-color: transparent;
      }
      .track.disabled .thumb {
        background-color: var(--lustrous-color-state-disabled-label);
        color: var(--lustrous-color-surface);
      }
      .track.disabled.checked {
        border-color: transparent;
        background-color: var(--lustrous-color-state-disabled);
      }
      .track.disabled.checked .thumb {
        background-color: var(--lustrous-color-surface);
        color: var(--lustrous-color-state-disabled-label);
      }
      .is-disabled .text,
      .is-disabled .supporting,
      .is-disabled .error-text {
        cursor: default;
        color: var(--lustrous-color-state-disabled-label);
      }

      @media (forced-colors: active) {
        .track {
          border-color: ButtonText;
          background-color: Canvas;
        }
        .track.checked {
          border-color: Highlight;
          background-color: Canvas;
        }
        .thumb {
          border: 1px solid ButtonText;
          background-color: ButtonText;
          color: Canvas;
          forced-color-adjust: none;
        }
        .track.checked .thumb {
          border-color: Highlight;
          background-color: Highlight;
          color: HighlightText;
        }
        .track.disabled,
        .track.disabled.checked {
          border-color: GrayText;
          background-color: Canvas;
        }
        .track.disabled .thumb,
        .track.disabled.checked .thumb {
          border-color: GrayText;
          background-color: GrayText;
          color: Canvas;
        }
        .track::before {
          border-color: Highlight;
        }
        .is-disabled .text,
        .is-disabled .supporting,
        .is-disabled .error-text {
          color: GrayText;
        }
      }
    `,
  ];

  /** Renders a non-interactive `aria-hidden="true"` `<span>` track for composite controls such as toggle menu items. @default false */
  @property({ type: Boolean, reflect: true }) decorative = false;
  /** Track size (`m` 52×32 or `s` 32×20). @default "m" */
  @property({ reflect: true }) size: LustrousSwitchSize = "m";
  /** Thumb icon shown when checked (size `m` only). */
  @property({ reflect: true }) icon?: LustrousIconName;
  /** Thumb icon shown when unchecked (size `m` only; expands resting thumb to 24px). */
  @property({ reflect: true, attribute: "off-icon" }) offIcon?: LustrousIconName;

  @query("button") private track!: HTMLButtonElement;
  private readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);
  private hostFormDisabled = false;

  private static hasUnassignedLightDomLabel(nodes: Iterable<Node>): boolean {
    for (const n of nodes) {
      if (n.nodeType === 1) {
        if (!(n as Element).getAttribute?.("slot")) return true;
      } else if (n.nodeType === 3 && (n.textContent?.trim() ?? "") !== "") {
        return true;
      }
    }
    return false;
  }

  protected override get validationAnchor(): HTMLElement | undefined {
    return this.track ?? undefined;
  }

  protected override get requiredValidationMessage(): string {
    return "Please turn on this switch to proceed.";
  }

  protected override onSlotChange(e: Event): void {
    const slot = e.currentTarget as HTMLSlotElement | null;
    if (!this.isConnected || !slot?.isConnected || slot.getRootNode() !== this.renderRoot) return;
    super.onSlotChange(e);
  }

  override formResetCallback(): void {
    if (this.decorative) return;
    super.formResetCallback();
  }

  override formStateRestoreCallback(state: string | File | FormData | null, _mode?: "restore" | "autocomplete"): void {
    if (this.decorative) return;
    super.formStateRestoreCallback(state);
  }

  override formDisabledCallback(disabled: boolean): void {
    this.hostFormDisabled = disabled;
    super.formDisabledCallback(this.decorative ? false : disabled);
  }

  protected override toggleFromUser(): void {
    if (this.decorative) return;
    super.toggleFromUser();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!isServer && changed.has("decorative")) {
      super.formDisabledCallback(this.decorative ? false : this.hostFormDisabled);
      if (
        this.isConnected &&
        !this.decorative &&
        !this.hasAttribute("defer-hydration") &&
        (this.hasUpdated || !this.arrivedWithShadowRoot) &&
        this.childNodes &&
        typeof this.childNodes[Symbol.iterator] === "function"
      ) {
        this.hasLabel = LustrousSwitch.hasUnassignedLightDomLabel(this.childNodes);
      }
    }
    if (!isServer) {
      this.toggleAttribute("data-has-label", !this.decorative && this.hasLabel);
      this.toggleAttribute("data-disabled", this.isDisabled);
    }
  }

  protected override updated(changed: PropertyValues): void {
    this.toggleAttribute("data-has-label", !this.decorative && this.hasLabel);
    this.toggleAttribute("data-disabled", this.isDisabled);
    if (this.decorative) {
      this.internals?.setFormValue(null);
      this.internals?.setValidity({});
      return;
    }
    if (
      !isServer &&
      this.isConnected &&
      !this.hasAttribute("defer-hydration") &&
      (changed.has("decorative") || changed.get("decorative") === true) &&
      (this.hasUpdated || !this.arrivedWithShadowRoot)
    ) {
      const slot = this.renderRoot.querySelector<HTMLSlotElement>("slot:not([name])");
      if (slot && slot.isConnected && slot.getRootNode() === this.renderRoot && typeof slot.assignedNodes === "function") {
        const next = slot
          .assignedNodes({ flatten: true })
          .some((n) => n.nodeType === 1 || (n.nodeType === 3 && (n.textContent?.trim() ?? "") !== ""));
        if (next !== this.hasLabel) {
          this.hasLabel = next;
        }
        this.toggleAttribute("data-has-label", this.hasLabel);
      }
    }
    if (changed.has("decorative")) {
      this.syncValidity();
      return;
    }
    super.updated(changed);
  }

  private onTrackClick() {
    if (!this.decorative && !this.isDisabled) this.toggleFromUser();
  }

  private onLabelClick() {
    if (this.decorative || this.isDisabled) return;
    this.track.focus();
    this.toggleFromUser();
  }

  protected override render() {
    const canShowIcons = this.size === "m";
    const iconName = canShowIcons ? (this.checked ? this.icon : this.offIcon) : undefined;
    const large = this.checked || (canShowIcons && !!this.offIcon);
    const trackClasses = [
      "track",
      this.decorative ? "decorative" : "",
      `size-${this.size}`,
      this.checked ? "checked" : "",
      this.isDisabled ? "disabled" : "",
    ]
      .filter(Boolean)
      .join(" ");
    const thumb = html`<span class="layer">
      <span part="thumb" class="thumb ${large ? "large" : ""}">${iconName ? renderIcon(iconName, "xs") : nothing}</span>
    </span>`;

    if (this.decorative) {
      return html`<span part="track" class=${trackClasses} aria-hidden="true">${thumb}</span>`;
    }

    const labelId = `${this.uid}-label`;
    const descId = `${this.uid}-desc`;
    const errorId = `${this.uid}-err`;
    const ariaInvalid = this.formAria.resolveAriaInvalid(this.isError);
    const describedBy = this.formAria.resolveAriaDescribedBy([
      this.errorMessage ? errorId : undefined,
      this.supportingText ? descId : undefined,
    ]);

    return html`<div
      class="${this.hasLabel ? "row" : this.errorMessage ? "standalone-error" : ""} ${this.isDisabled ? "is-disabled" : ""}"
      role=${this.hasLabel && this.isDisabled ? "group" : nothing}
      aria-disabled=${this.hasLabel && this.isDisabled ? "true" : nothing}
    >
      <span part="label" class="text" ?hidden=${!this.hasLabel} @click=${this.onLabelClick}>
        <span id=${labelId}><slot @slotchange=${this.onSlotChange}></slot></span>
        ${this.supportingText ? html`<span class="supporting" id=${descId}>${this.supportingText}</span>` : nothing}
        ${this.errorMessage && this.hasLabel
          ? html`<span class="error-text" id=${errorId} role="alert">${this.errorMessage}</span>`
          : nothing}
      </span>
      <button
        part="track"
        class=${trackClasses}
        type="button"
        role="switch"
        aria-checked=${this.checked ? "true" : "false"}
        aria-required=${this.required ? "true" : nothing}
        aria-invalid=${ariaInvalid ?? nothing}
        aria-label=${this.label || nothing}
        aria-labelledby=${!this.label && this.hasLabel ? labelId : nothing}
        aria-describedby=${describedBy ?? nothing}
        ?disabled=${this.isDisabled}
        @click=${this.onTrackClick}
      >
        ${thumb}
      </button>
      ${this.errorMessage && !this.hasLabel
        ? html`<span class="error-text" id=${errorId} role="alert">${this.errorMessage}</span>`
        : nothing}
      ${this.formAria.renderMirroredDescription()}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-switch": LustrousSwitch;
  }
}
