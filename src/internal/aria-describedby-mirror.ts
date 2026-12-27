import { isServer, type ReactiveControllerHost } from "lit";

/**
 * Shared dirty-gated IDREF mirror helper used by `AccessibleDescriptionController`
 * and `FormAriaController`.
 *
 * Avoids redundant `getElementById()` queries, whitespace normalization, and
 * `MutationObserver` churn during steady-state Lit renders while still resolving
 * late-mounted siblings and live DOM mutations.
 */
export class AriaDescribedByMirror {
  private readonly host: ReactiveControllerHost & HTMLElement;
  private mirroredText = "";
  private observer?: MutationObserver;
  private observedNodes: Element[] = [];
  private dirty = true;
  private hasUnresolved = false;

  constructor(host: ReactiveControllerHost & HTMLElement) {
    this.host = host;
  }

  /** Current mirrored description text resolved from host `aria-describedby` IDREFs. */
  get text(): string {
    return this.mirroredText;
  }

  /** Marks the mirror dirty so the next `syncIfNeeded()` re-resolves IDREFs. */
  markDirty(): void {
    this.dirty = true;
  }

  /** Called when the host's `aria-describedby` attribute changes. */
  handleAttributeChange(): void {
    this.dirty = true;
    this.sync(false);
  }

  /** Called on `hostConnected`. */
  connect(): void {
    this.dirty = true;
    this.sync(true);
  }

  /**
   * Called on `hostUpdated`. Only runs full IDREF resolution when dirty, when an IDREF
   * was previously unresolved (e.g. late-mounted sibling), or when an observed target
   * has been disconnected from the DOM.
   */
  syncIfNeeded(requestUpdateIfChanged = true): void {
    if (!this.dirty && !this.hasUnresolved && !this.hasDisconnectedNode()) return;
    this.sync(requestUpdateIfChanged);
  }

  /** Called on `hostDisconnected`. */
  disconnect(): void {
    this.disconnectObserver();
    this.dirty = true;
  }

  /** Resolves host `aria-describedby` IDREFs and refreshes `MutationObserver` subscriptions. */
  sync(requestUpdateIfChanged = true): void {
    if (isServer || !this.host.isConnected) return;
    this.dirty = false;
    this.hasUnresolved = false;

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
        if (!el) {
          this.hasUnresolved = true;
          continue;
        }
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

  private hasDisconnectedNode(): boolean {
    for (let i = 0; i < this.observedNodes.length; i += 1) {
      if (!this.observedNodes[i]!.isConnected) return true;
    }
    return false;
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
    if (this.observer) {
      this.observer.disconnect();
      this.observer = undefined;
    }
    if (this.observedNodes.length > 0) {
      this.observedNodes = [];
    }
  }
}
