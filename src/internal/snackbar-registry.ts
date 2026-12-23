const connectedSnackbars = new Set<HTMLElement>();

/**
 * Registers a live snackbar host so modal overlays can exempt it and its
 * composed ancestors without scanning the DOM or shadow roots.
 */
export function registerSnackbar(el: HTMLElement): void {
  connectedSnackbars.add(el);
}

/** Unregisters a snackbar host when it disconnects from the DOM. */
export function unregisterSnackbar(el: HTMLElement): void {
  connectedSnackbars.delete(el);
}

/**
 * Returns currently connected registered snackbar hosts, optionally filtered
 * to those belonging to `ownerDocument`.
 */
export function getConnectedSnackbars(ownerDocument?: Document | null): HTMLElement[] {
  const result: HTMLElement[] = [];
  for (const el of connectedSnackbars) {
    if (!el.isConnected) continue;
    if (ownerDocument && el.ownerDocument !== ownerDocument) continue;
    result.push(el);
  }
  return result;
}
