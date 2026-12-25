const openModals = new Set<HTMLElement>();

/**
 * Registers an actively open modal host (`<lustrous-modal>` subclasses and modal
 * `<lustrous-popover>`) so `<lustrous-side-panel>` can check modal presence in O(1)
 * on Escape without walking the entire document and shadow roots.
 */
export function registerOpenModal(el: HTMLElement): void {
  openModals.add(el);
}

/** Unregisters a modal host when it begins closing, finishes closing, or disconnects. */
export function unregisterOpenModal(el: HTMLElement): void {
  openModals.delete(el);
}

/**
 * Returns `true` if any registered modal host is currently connected (and belongs
 * to `ownerDocument`, when provided).
 */
export function hasOpenModal(ownerDocument?: Document | null): boolean {
  for (const el of openModals) {
    if (!el.isConnected) continue;
    if (ownerDocument && el.ownerDocument !== ownerDocument) continue;
    return true;
  }
  return false;
}
