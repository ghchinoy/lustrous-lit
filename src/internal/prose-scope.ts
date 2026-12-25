export type ProseScopeParticipant = Element & { hasConnected?: boolean; reconnectScope?: () => void };

function reconnectParticipant(el: Element): void {
  const candidate = el as ProseScopeParticipant;
  if (candidate.hasConnected && typeof candidate.reconnectScope === "function") {
    candidate.reconnectScope();
  }
}

/**
 * Re-binds `<lustrous-prose-direction-scope>` and `<lustrous-prose-text>` elements (and
 * any matching descendants) across the flat tree after slot distribution changes,
 * e.g. when entering an overlay boundary carrying `data-lustrous-prose-direction-reset`.
 */
export function reconnectProseScopes(nodes: Iterable<Element>): void {
  const seen = new Set<Element>();
  for (const node of nodes) {
    if (!seen.has(node)) {
      seen.add(node);
      if (node.tagName === "LUSTROUS-PROSE-DIRECTION-SCOPE" || node.tagName === "LUSTROUS-PROSE-TEXT") {
        reconnectParticipant(node);
      }
    }
    for (const desc of node.querySelectorAll("lustrous-prose-direction-scope, lustrous-prose-text")) {
      if (!seen.has(desc)) {
        seen.add(desc);
        reconnectParticipant(desc);
      }
    }
  }
}
