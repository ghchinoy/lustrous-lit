const openModals = new Set<HTMLElement>();
const externalModals = new Set<HTMLElement>();

/**
 * Registers an actively open modal host (`<lustrous-modal>` subclasses and modal
 * `<lustrous-popover>`) so `<lustrous-side-panel>` and shortcut scopes can check
 * modal presence in O(1) on Escape without walking the entire document and shadow roots.
 */
export function registerOpenModal(el: HTMLElement): void {
  openModals.add(el);
}

/** Unregisters a modal host when it begins closing, finishes closing, or disconnects. */
export function unregisterOpenModal(el: HTMLElement): void {
  openModals.delete(el);
}

/**
 * Returns `true` if any registered Lustrous modal host is currently connected
 * (and belongs to `ownerDocument`, when provided).
 */
export function hasOpenModal(ownerDocument?: Document | null): boolean {
  for (const el of openModals) {
    if (!el.isConnected) {
      openModals.delete(el);
      continue;
    }
    if (ownerDocument && el.ownerDocument !== ownerDocument) continue;
    return true;
  }
  return false;
}

/**
 * Registers a third-party or unfocused external modal element so Lustrous shortcuts
 * and overlay Escape handling yield to it in O(1) time without scanning the DOM.
 */
export function registerExternalModal(el: HTMLElement): void {
  externalModals.add(el);
}

/** Unregisters a previously registered external modal element. */
export function unregisterExternalModal(el: HTMLElement): void {
  externalModals.delete(el);
}

/**
 * Returns `true` if any registered external modal element passes `predicate`
 * while still connected to the document (pruning disconnected entries automatically).
 */
export function hasRegisteredExternalModal(
  predicate?: (el: HTMLElement) => boolean,
  ownerDocument?: Document | null,
): boolean {
  for (const el of externalModals) {
    if (!el.isConnected) {
      externalModals.delete(el);
      continue;
    }
    if (ownerDocument && el.ownerDocument !== ownerDocument) continue;
    if (!predicate || predicate(el)) return true;
  }
  return false;
}
