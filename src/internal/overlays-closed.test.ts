import { describe, expect, it, vi } from "vitest";
import "../index.js";
import { getSharedShortcutManager } from "../theme/shortcuts.js";
import { fixture } from "../test/fixture.js";

function captureKeyFlag(options?: boolean | AddEventListenerOptions | EventListenerOptions): boolean {
  if (typeof options === "boolean") return options;
  return Boolean(options?.capture);
}

function trackDocumentKeyboardListeners() {
  const active = new Map<string, Set<EventListenerOrEventListenerObject>>();
  const keyFor = (type: string, capture: boolean) => `${type}:${capture ? "capture" : "bubble"}`;

  const origAdd = document.addEventListener.bind(document);
  const origRemove = document.removeEventListener.bind(document);

  const addSpy = vi.spyOn(document, "addEventListener").mockImplementation((type, listener, options) => {
    if ((type === "keydown" || type === "keyup") && listener) {
      const key = keyFor(type, captureKeyFlag(options));
      let set = active.get(key);
      if (!set) {
        set = new Set();
        active.set(key, set);
      }
      set.add(listener);
    }
    return origAdd(type, listener, options);
  });

  const removeSpy = vi.spyOn(document, "removeEventListener").mockImplementation((type, listener, options) => {
    if ((type === "keydown" || type === "keyup") && listener) {
      const key = keyFor(type, captureKeyFlag(options));
      active.get(key)?.delete(listener);
    }
    return origRemove(type, listener, options);
  });

  const count = (type?: "keydown" | "keyup", capture?: boolean): number => {
    let total = 0;
    for (const [key, set] of active.entries()) {
      const [t, phase] = key.split(":");
      if (type && t !== type) continue;
      if (capture !== undefined && (phase === "capture") !== capture) continue;
      total += set.size;
    }
    return total;
  };

  const restore = () => {
    addSpy.mockRestore();
    removeSpy.mockRestore();
  };

  return { count, restore };
}

describe("overlays closed visibility", () => {
  it.each([
    [
      "lustrous-tooltip",
      `<lustrous-tooltip content="Hello"><button>T</button></lustrous-tooltip>`,
      (el: HTMLElement) => el.querySelector<HTMLElement>('[slot="bubble"]')!,
    ],
    [
      "lustrous-popover",
      `<lustrous-popover heading="Card" content="Details"><button>P</button></lustrous-popover>`,
      (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>("[popover]")!,
    ],
    [
      "lustrous-menu",
      `<lustrous-menu><button slot="trigger">M</button></lustrous-menu>`,
      (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>("[popover]")!,
    ],
    [
      "lustrous-select",
      `<lustrous-select label="Role"><option value="a">Admin</option></lustrous-select>`,
      (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>("[popover]")!,
    ],
    [
      "lustrous-modal",
      `<lustrous-modal label="Modal"><div>Body</div></lustrous-modal>`,
      (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>("dialog")!,
    ],
    [
      "lustrous-dialog",
      `<lustrous-dialog modal heading="Confirm">Body</lustrous-dialog>`,
      (el: HTMLElement) =>
        el.shadowRoot!.querySelector("lustrous-modal")?.shadowRoot?.querySelector<HTMLElement>("dialog") ?? null,
    ],
    [
      "lustrous-bottom-sheet",
      `<lustrous-bottom-sheet label="Sheet">Body</lustrous-bottom-sheet>`,
      (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLElement>("dialog")!,
    ],
  ])("%s does not paint its overlay surface while closed", async (_name, markup, findSurface) => {
    const el = await fixture<HTMLElement>(markup);
    const surface = findSurface(el);
    if (surface !== null) {
      expect(surface.checkVisibility()).toBe(false);
    }
  });
});

describe("overlays closed document keyboard listeners", () => {
  it.each([
    ["lustrous-tooltip", `<lustrous-tooltip content="Hello"><button>T</button></lustrous-tooltip>`],
    ["lustrous-menu", `<lustrous-menu><button slot="trigger">M</button></lustrous-menu>`],
    ["lustrous-select", `<lustrous-select label="Role"><option value="a">Admin</option></lustrous-select>`],
    ["lustrous-modal", `<lustrous-modal label="Modal"><div>Body</div></lustrous-modal>`],
    ["lustrous-bottom-sheet", `<lustrous-bottom-sheet label="Sheet"><div>Body</div></lustrous-bottom-sheet>`],
    ["lustrous-side-panel", `<lustrous-side-panel label="Panel"><div>Body</div></lustrous-side-panel>`],
    ["lustrous-sidebar-drawer", `<lustrous-sidebar-drawer label="Nav"><div>Nav</div></lustrous-sidebar-drawer>`],
  ])("%s attaches zero document keydown/keyup listeners while closed", async (_name, markup) => {
    // Ensure the singleton shortcut manager is already initialized before spying.
    getSharedShortcutManager();
    const tracker = trackDocumentKeyboardListeners();
    try {
      await fixture<HTMLElement>(markup);
      expect(tracker.count("keydown")).toBe(0);
      expect(tracker.count("keyup")).toBe(0);
    } finally {
      tracker.restore();
    }
  });

  it("closed lustrous-modal instances schedule zero setTimeout callbacks on Escape keyup", async () => {
    await fixture<HTMLElement>(`
      <div>
        <lustrous-modal label="Modal 1"><div>Body 1</div></lustrous-modal>
        <lustrous-modal label="Modal 2"><div>Body 2</div></lustrous-modal>
        <lustrous-bottom-sheet label="Sheet 1"><div>Sheet</div></lustrous-bottom-sheet>
        <lustrous-sidebar-drawer label="Drawer 1"><div>Drawer</div></lustrous-sidebar-drawer>
      </div>
    `);
    const timeoutSpy = vi.spyOn(window, "setTimeout");
    try {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      document.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", bubbles: true, cancelable: true }));
      expect(timeoutSpy).not.toHaveBeenCalled();
    } finally {
      timeoutSpy.mockRestore();
    }
  });

  it.each([
    [
      "lustrous-tooltip",
      `<lustrous-tooltip content="Hello"><button>T</button></lustrous-tooltip>`,
      { keydownCapture: 1, keydownBubble: 0, keyupCapture: 0 },
      false,
    ],
    [
      "lustrous-menu",
      `<lustrous-menu><button slot="trigger">M</button><lustrous-menu-item value="a">A</lustrous-menu-item></lustrous-menu>`,
      { keydownCapture: 0, keydownBubble: 1, keyupCapture: 0 },
      false,
    ],
    [
      "lustrous-select",
      `<lustrous-select label="Role"><option value="a">Admin</option></lustrous-select>`,
      { keydownCapture: 0, keydownBubble: 1, keyupCapture: 0 },
      false,
    ],
    [
      "lustrous-modal",
      `<lustrous-modal label="Modal"><div>Body</div></lustrous-modal>`,
      { keydownCapture: 1, keydownBubble: 1, keyupCapture: 1 },
      false,
    ],
    [
      "lustrous-bottom-sheet",
      `<lustrous-bottom-sheet label="Sheet"><div>Body</div></lustrous-bottom-sheet>`,
      { keydownCapture: 1, keydownBubble: 1, keyupCapture: 1 },
      false,
    ],
    [
      "lustrous-sidebar-drawer",
      `<lustrous-sidebar-drawer label="Nav"><div>Nav</div></lustrous-sidebar-drawer>`,
      { keydownCapture: 1, keydownBubble: 1, keyupCapture: 1 },
      false,
    ],
    [
      "lustrous-side-panel",
      `<lustrous-side-panel label="Panel" presentation="takeover"><div>Body</div></lustrous-side-panel>`,
      { keydownCapture: 1, keydownBubble: 1, keyupCapture: 0 },
      true,
    ],
  ])(
    "%s attaches expected listeners when open, handles Escape, and removes listeners on close and disconnect",
    async (_name, markup, expected, emitsCloseRequestOnly) => {
      getSharedShortcutManager();
      const tracker = trackDocumentKeyboardListeners();
      try {
        const el = await fixture<HTMLElement & { open: boolean; updateComplete: Promise<boolean> }>(markup);
        expect(tracker.count()).toBe(0);

        // Open attaches expected listeners
        el.open = true;
        await el.updateComplete;
        expect(tracker.count("keydown", true)).toBe(expected.keydownCapture);
        expect(tracker.count("keydown", false)).toBe(expected.keydownBubble);
        expect(tracker.count("keyup", true)).toBe(expected.keyupCapture);

        // Pressing Escape dismisses (or requests close for side-panel)
        let closeRequested = false;
        el.addEventListener("lustrous-close-request", () => {
          closeRequested = true;
          if (emitsCloseRequestOnly) el.open = false;
        });
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        await el.updateComplete;
        if (emitsCloseRequestOnly) {
          expect(closeRequested).toBe(true);
        }
        expect(el.open).toBe(false);
        expect(tracker.count()).toBe(0);

        // Re-open and disconnect removes all listeners
        el.open = true;
        await el.updateComplete;
        expect(tracker.count()).toBeGreaterThan(0);
        el.remove();
        expect(tracker.count()).toBe(0);
      } finally {
        tracker.restore();
      }
    },
  );

  it.each([
    [
      "lustrous-tooltip",
      `<lustrous-tooltip open content="Hello"><button>T</button></lustrous-tooltip>`,
      1,
    ],
    [
      "lustrous-menu",
      `<lustrous-menu open><button slot="trigger">M</button><lustrous-menu-item value="a">A</lustrous-menu-item></lustrous-menu>`,
      1,
    ],
    [
      "lustrous-select",
      `<lustrous-select open label="Role"><option value="a">Admin</option></lustrous-select>`,
      1,
    ],
    [
      "lustrous-modal",
      `<lustrous-modal open label="Modal"><div>Body</div></lustrous-modal>`,
      3,
    ],
    [
      "lustrous-side-panel",
      `<lustrous-side-panel open label="Panel" presentation="takeover"><div>Body</div></lustrous-side-panel>`,
      2,
    ],
  ])("%s mounted with open initially true attaches listeners immediately on connect", async (_name, markup, expectedCount) => {
    getSharedShortcutManager();
    const tracker = trackDocumentKeyboardListeners();
    try {
      const el = await fixture<HTMLElement>(markup);
      expect(tracker.count()).toBe(expectedCount);
      el.remove();
      expect(tracker.count()).toBe(0);
    } finally {
      tracker.restore();
    }
  });

  it("lustrous-side-panel respects close-on-escape when toggling listeners", async () => {
    getSharedShortcutManager();
    const tracker = trackDocumentKeyboardListeners();
    try {
      const el = await fixture<HTMLElement & { open: boolean; closeOnEscape: boolean; updateComplete: Promise<boolean> }>(
        `<lustrous-side-panel open close-on-escape="false" label="Panel"><div>Body</div></lustrous-side-panel>`,
      );
      expect(tracker.count()).toBe(0);

      el.closeOnEscape = true;
      await el.updateComplete;
      expect(tracker.count("keydown", true)).toBe(1);
      expect(tracker.count("keydown", false)).toBe(1);

      el.closeOnEscape = false;
      await el.updateComplete;
      expect(tracker.count()).toBe(0);
    } finally {
      tracker.restore();
    }
  });
});
