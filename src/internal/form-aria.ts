import { html, isServer, nothing, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from "lit";
import { lustrousSrOnly } from "./a11y.js";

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
  readonly descriptionId: string;

  private mirroredText = "";
  private observer?: MutationObserver;
  private observedNodes: Element[] = [];

  constructor(host: ReactiveControllerHost & HTMLElement, descriptionId: string) {
    this.host = host;
    this.descriptionId = descriptionId;
    host.addController(this);
  }

  /** Called from the host's `attributeChangedCallback`. */
  handleAttributeChange(name: string): void {
    if (name === "aria-invalid") {
      this.host.requestUpdate();
    } else if (name === "aria-describedby") {
      this.sync(false);
      this.host.requestUpdate();
    }
  }

  hostConnected(): void {
    this.sync(true);
  }

  hostUpdated(): void {
    this.sync(true);
  }

  hostDisconnected(): void {
    this.disconnectObserver();
  }

  /** Current mirrored text resolved from host `aria-describedby` IDREFs. */
  get hostDescriptionText(): string {
    return this.mirroredText;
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
    if (this.mirroredText && !ids.includes(this.descriptionId)) {
      ids.push(this.descriptionId);
    }
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  /** Renders the visually hidden Shadow DOM node mirroring host `aria-describedby` text. */
  renderMirroredDescription(): TemplateResult | typeof nothing {
    if (!this.mirroredText) return nothing;
    return html`<span id=${this.descriptionId} class="sr-only">${this.mirroredText}</span>`;
  }

  /** Resolves host `aria-describedby` IDREFs and refreshes `MutationObserver` subscriptions. */
  sync(requestUpdateIfChanged = true): void {
    if (isServer || !this.host.isConnected) return;

    const raw = this.host.getAttribute("aria-describedby")?.trim() ?? "";
    if (!raw) {
      this.disconnectObserver();
      if (this.mirroredText !== "") {
        this.mirroredText = "";
        if (requestUpdateIfChanged) this.host.requestUpdate();
      }
      return;
    }

    const root = this.host.getRootNode();
    const getById =
      root && "getElementById" in root && typeof (root as Document | ShadowRoot).getElementById === "function"
        ? (id: string) => (root as Document | ShadowRoot).getElementById(id)
        : null;

    const seen = new Set<string>();
    const resolved: Element[] = [];
    const texts: string[] = [];

    if (getById) {
      for (const id of raw.split(/\s+/)) {
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const el = getById(id);
        if (!el) continue;
        resolved.push(el);
        const text = (el.textContent ?? "").trim().replace(/\s+/g, " ");
        if (text) texts.push(text);
      }
    }

    this.updateObservedNodes(resolved);

    const nextText = texts.join(" ");
    if (nextText !== this.mirroredText) {
      this.mirroredText = nextText;
      if (requestUpdateIfChanged) this.host.requestUpdate();
    }
  }

  private updateObservedNodes(nextNodes: Element[]): void {
    const unchanged =
      nextNodes.length === this.observedNodes.length &&
      nextNodes.every((node, i) => node === this.observedNodes[i]);
    if (unchanged) return;

    this.disconnectObserver();
    if (nextNodes.length === 0 || typeof MutationObserver === "undefined") return;

    this.observer = new MutationObserver(() => this.sync(true));
    for (const node of nextNodes) {
      this.observer.observe(node, { childList: true, subtree: true, characterData: true });
    }
    this.observedNodes = nextNodes;
  }

  private disconnectObserver(): void {
    this.observer?.disconnect();
    this.observer = undefined;
    this.observedNodes = [];
  }
}
