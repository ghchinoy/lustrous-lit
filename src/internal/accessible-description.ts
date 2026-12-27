import {
  html,
  isServer,
  nothing,
  type ReactiveController,
  type ReactiveControllerHost,
  type TemplateResult,
} from "lit";
import { lustrousSrOnly } from "./a11y.js";

/** Host ARIA description attributes observed and forwarded by `AccessibleDescriptionController`. */
export const ACCESSIBLE_DESCRIPTION_OBSERVED_ATTRIBUTES = ["aria-description", "aria-describedby"] as const;

/** Shared `.sr-only` stylesheet for shadowed accessible descriptions. */
export const accessibleDescriptionStyles = lustrousSrOnly;

/**
 * Shared Lit `ReactiveController` for focus-delegating Shadow DOM interactive controls
 * (`<lustrous-button>`, `<lustrous-pressable>`, `<lustrous-link>`, `<lustrous-list-item>`, etc.).
 *
 * - Forwards host `aria-description` and mirrors space-separated host `aria-describedby` IDREFs
 *   resolved against `host.getRootNode()` into a single shadow-local `.sr-only` `<span>`.
 * - Watches referenced elements via `MutationObserver` so live caption updates propagate
 *   automatically and disconnects cleanly on `hostDisconnected` or when `aria-describedby` clears.
 * - Fully SSR-safe: skips DOM root lookups and `MutationObserver` creation on the server.
 */
export class AccessibleDescriptionController implements ReactiveController {
  private readonly host: ReactiveControllerHost & HTMLElement;
  readonly descriptionId: string;

  private mirroredDescribedByText = "";
  private observer?: MutationObserver;
  private observedNodes: Element[] = [];

  constructor(host: ReactiveControllerHost & HTMLElement, descriptionId = "a11y-desc") {
    this.host = host;
    this.descriptionId = descriptionId;
    host.addController(this);
  }

  /** Called from the host's `attributeChangedCallback`. */
  handleAttributeChange(name: string): void {
    if (name === "aria-description") {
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

  /** Resolved combined description text from host `aria-description` and `aria-describedby`. */
  get descriptionText(): string {
    const parts: string[] = [];
    const propVal = (this.host as HTMLElement & { ariaDescription?: string | null }).ariaDescription;
    const direct = (propVal ?? this.host.getAttribute("aria-description"))?.trim().replace(/\s+/g, " ") ?? "";
    if (direct) parts.push(direct);
    if (this.mirroredDescribedByText && this.mirroredDescribedByText !== direct) {
      parts.push(this.mirroredDescribedByText);
    }
    return parts.join(" ");
  }

  /**
   * Computes merged `aria-describedby` token list for the internal focusable control,
   * appending `this.descriptionId` when host `aria-description` or `aria-describedby` resolves to text.
   */
  resolveAriaDescribedBy(internalIds: readonly (string | false | null | undefined)[] = []): string | undefined {
    const ids: string[] = [];
    for (const id of internalIds) {
      const trimmed = id ? id.trim() : "";
      if (!trimmed) continue;
      for (const token of trimmed.split(/\s+/)) {
        if (token && !ids.includes(token)) ids.push(token);
      }
    }
    if (this.descriptionText && !ids.includes(this.descriptionId)) {
      ids.push(this.descriptionId);
    }
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  /** Renders the shadow-local `.sr-only` span holding the forwarded/mirrored description text. */
  renderDescription(): TemplateResult | typeof nothing {
    const text = this.descriptionText;
    if (!text) return nothing;
    return html`<span id=${this.descriptionId} class="sr-only">${text}</span>`;
  }

  /** Resolves host `aria-describedby` IDREFs and refreshes `MutationObserver` subscriptions. */
  sync(requestUpdateIfChanged = true): void {
    if (isServer || !this.host.isConnected) return;

    const raw = this.host.getAttribute("aria-describedby")?.trim() ?? "";
    if (!raw) {
      this.disconnectObserver();
      if (this.mirroredDescribedByText !== "") {
        this.mirroredDescribedByText = "";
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
    if (nextText !== this.mirroredDescribedByText) {
      this.mirroredDescribedByText = nextText;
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
