import {
  html,
  isServer,
  nothing,
  type ReactiveController,
  type ReactiveControllerHost,
  type TemplateResult,
} from "lit";
import { lustrousSrOnly } from "./a11y.js";
import { AriaDescribedByMirror } from "./aria-describedby-mirror.js";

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
  private readonly mirror: AriaDescribedByMirror;
  readonly descriptionId: string;

  constructor(host: ReactiveControllerHost & HTMLElement, descriptionId = "a11y-desc") {
    this.host = host;
    this.descriptionId = descriptionId;
    this.mirror = new AriaDescribedByMirror(host);
    host.addController(this);
  }

  /** Called from the host's `attributeChangedCallback`. */
  handleAttributeChange(name: string): void {
    if (name === "aria-description") {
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

  /** Resolved combined description text from host `aria-description` and `aria-describedby`. */
  get descriptionText(): string {
    const parts: string[] = [];
    const propVal = (this.host as HTMLElement & { ariaDescription?: string | null }).ariaDescription;
    const direct = (propVal ?? this.host.getAttribute("aria-description"))?.trim().replace(/\s+/g, " ") ?? "";
    if (direct) parts.push(direct);
    const mirrored = this.mirror.text;
    if (mirrored && mirrored !== direct) {
      parts.push(mirrored);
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
    this.mirror.sync(requestUpdateIfChanged);
  }
}
