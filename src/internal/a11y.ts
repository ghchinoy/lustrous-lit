import { unsafeCSS } from "lit";

/**
 * Hides content visually while keeping it in the accessibility tree for
 * live-region announcements and screen-reader labels. Not for focusable controls.
 */
export const VISUALLY_HIDDEN =
  "position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap;";

/** `.sr-only { … }` utility for component styles. */
export const lustrousSrOnly = unsafeCSS(`.sr-only { ${VISUALLY_HIDDEN} }`);

export interface AriaDescriptionSyncOptions {
  readonly target: Element | null | undefined;
  readonly bubble: Element | null | undefined;
  readonly bubbleId: string;
  readonly text: string;
  readonly active: boolean;
  /** When true, prefers `aria-describedby` for same-root native elements; otherwise uses `aria-description`. */
  readonly preferDescribedBy: boolean;
}

function setDescribedByToken(el: Element, bubbleId: string, present: boolean): void {
  const existing = (el.getAttribute("aria-describedby") ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!present && !existing.includes(bubbleId)) return;
  const deduped: string[] = [];
  for (const token of existing) {
    if (!deduped.includes(token)) deduped.push(token);
  }
  const next = present
    ? deduped.includes(bubbleId)
      ? deduped
      : [...deduped, bubbleId]
    : deduped.filter((token) => token !== bubbleId);
  if (next.length === 0) {
    el.removeAttribute("aria-describedby");
  } else {
    const joined = next.join(" ");
    if (el.getAttribute("aria-describedby") !== joined) {
      el.setAttribute("aria-describedby", joined);
    }
  }
}

/**
 * Coordinates programmatic tooltip descriptions across native elements, custom elements,
 * and cross-root `.anchor` targets while preserving and restoring caller ARIA attributes.
 *
 * - Uses `aria-describedby` (WCAG 2.2 Technique ARIA1) when `preferDescribedBy` is true,
 *   the target is a native element, and target and bubble share a DOM root.
 * - Uses `aria-description` on custom-element hosts and `.anchor` / cross-root targets,
 *   preserving any pre-existing caller `aria-description` and restoring it on clear/disconnect.
 */
export class AriaDescriptionBinder {
  private currentTarget: Element | null = null;
  private mode: "describedby" | "description" | null = null;
  private bubbleId = "";
  private prevDescription: string | null = null;
  private appliedDescription: string | null = null;

  sync(options: AriaDescriptionSyncOptions): void {
    const { target, bubble, bubbleId, active, preferDescribedBy } = options;
    const text = options.text.trim();

    if (!active || !target || !text) {
      this.clear();
      return;
    }

    const useDescribedBy =
      preferDescribedBy &&
      Boolean(bubble) &&
      Boolean(bubbleId) &&
      !target.localName.includes("-") &&
      target.getRootNode() === bubble!.getRootNode();
    const nextMode: "describedby" | "description" = useDescribedBy ? "describedby" : "description";

    if (
      this.currentTarget &&
      (this.currentTarget !== target || this.mode !== nextMode || (nextMode === "describedby" && this.bubbleId !== bubbleId))
    ) {
      this.clear();
    }

    if (nextMode === "describedby") {
      this.currentTarget = target;
      this.mode = "describedby";
      this.bubbleId = bubbleId;
      setDescribedByToken(target, bubbleId, true);
      return;
    }

    if (this.currentTarget !== target || this.mode !== "description") {
      this.prevDescription = target.getAttribute("aria-description");
      this.currentTarget = target;
      this.mode = "description";
    }

    const prevTrimmed = this.prevDescription?.trim() ?? "";
    const prevBase = prevTrimmed.replace(/\.+$/, "");
    const nextValue =
      prevBase && prevTrimmed !== text ? `${prevBase}. ${text}` : prevTrimmed || text;
    if (target.getAttribute("aria-description") !== nextValue) {
      target.setAttribute("aria-description", nextValue);
    }
    this.appliedDescription = nextValue;
  }

  clear(): void {
    if (!this.currentTarget || !this.mode) return;
    if (this.mode === "describedby") {
      setDescribedByToken(this.currentTarget, this.bubbleId, false);
    } else if (this.mode === "description") {
      if (this.currentTarget.getAttribute("aria-description") === this.appliedDescription) {
        if (this.prevDescription === null) {
          this.currentTarget.removeAttribute("aria-description");
        } else {
          this.currentTarget.setAttribute("aria-description", this.prevDescription);
        }
      }
    }
    this.currentTarget = null;
    this.mode = null;
    this.bubbleId = "";
    this.prevDescription = null;
    this.appliedDescription = null;
  }
}
