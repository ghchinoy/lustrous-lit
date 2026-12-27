import { html, nothing, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from "lit";
import { lustrousSrOnly } from "./a11y.js";
import { AriaDescribedByMirror } from "./aria-describedby-mirror.js";

/** Host ARIA attributes observed and forwarded by `FormAriaController`. */
export const FORM_ARIA_OBSERVED_ATTRIBUTES = ["aria-invalid", "aria-describedby"] as const;

/** Shared `.sr-only` stylesheet (backed by `VISUALLY_HIDDEN`) for mirrored host descriptions. */
export const formAriaStyles = lustrousSrOnly;

/**
 * Shared Lit ReactiveController for form controls that forwards host `aria-invalid`
 * and `aria-describedby` attributes onto an internal Shadow DOM focusable control.
 *
 * - Resolves host `aria-describedby` IDREFs in the host's root node (`Document` or
 *   `ShadowRoot`) and mirrors their text into a visually hidden Shadow DOM node.
 * - Watches referenced light-DOM nodes with `MutationObserver` so dynamic text updates
 *   propagate automatically, disconnecting on `hostDisconnected` to prevent leaks.
 * - Fully SSR-safe: avoids touching `document`, `MutationObserver`, or DOM APIs when
 *   `isServer` is true.
 */
export class FormAriaController implements ReactiveController {
  private readonly host: ReactiveControllerHost & HTMLElement;
  private readonly mirror: AriaDescribedByMirror;
  readonly descriptionId: string;

  constructor(host: ReactiveControllerHost & HTMLElement, descriptionId: string) {
    this.host = host;
    this.descriptionId = descriptionId;
    this.mirror = new AriaDescribedByMirror(host);
    host.addController(this);
  }

  /** Called from the host's `attributeChangedCallback`. */
  handleAttributeChange(name: string): void {
    if (name === "aria-invalid") {
      this.host.requestUpdate();
    } else if (name === "aria-describedby") {
      this.mirror.handleAttributeChange();
      this.host.requestUpdate();
    }
  }

  hostConnected(): void {
    this.mirror.connect();
  }

  hostUpdated(): void {
    this.mirror.syncIfNeeded(true);
  }

  hostDisconnected(): void {
    this.mirror.disconnect();
  }

  /** Current mirrored text resolved from host `aria-describedby` IDREFs. */
  get hostDescriptionText(): string {
    return this.mirror.text;
  }

  /**
   * Computes merged `aria-invalid` for the internal focusable control.
   * Returns `"true"` when `internalInvalid` is true; otherwise forwards a non-empty
   * host `aria-invalid` value other than `"false"`.
   */
  resolveAriaInvalid(internalInvalid = false): string | undefined {
    if (internalInvalid) return "true";
    const hostVal = this.host.getAttribute("aria-invalid")?.trim();
    if (!hostVal || hostVal === "false") return undefined;
    return hostVal;
  }

  /**
   * Computes merged `aria-describedby` for the internal focusable control,
   * appending the mirrored host description ID when host `aria-describedby` resolves to text.
   */
  resolveAriaDescribedBy(internalIds: readonly (string | false | null | undefined)[]): string | undefined {
    const ids: string[] = [];
    for (const id of internalIds) {
      if (id && !ids.includes(id)) ids.push(id);
    }
    if (this.mirror.text && !ids.includes(this.descriptionId)) {
      ids.push(this.descriptionId);
    }
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  /** Renders the visually hidden Shadow DOM node mirroring host `aria-describedby` text. */
  renderMirroredDescription(): TemplateResult | typeof nothing {
    const text = this.mirror.text;
    if (!text) return nothing;
    return html`<span id=${this.descriptionId} class="sr-only">${text}</span>`;
  }

  /** Resolves host `aria-describedby` IDREFs and refreshes `MutationObserver` subscriptions. */
  sync(requestUpdateIfChanged = true): void {
    this.mirror.sync(requestUpdateIfChanged);
  }
}
