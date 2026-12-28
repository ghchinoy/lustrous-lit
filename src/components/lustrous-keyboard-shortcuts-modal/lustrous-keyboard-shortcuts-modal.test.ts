import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { fixture, setViewport } from "../../test/fixture.js";
import "../lustrous-banner/lustrous-banner.js";
import type { LustrousBanner } from "../lustrous-banner/lustrous-banner.js";
import type { LustrousKbd } from "../lustrous-kbd/lustrous-kbd.js";
import type { LustrousKeyboardShortcutsModal } from "./lustrous-keyboard-shortcuts-modal.js";
import "./lustrous-keyboard-shortcuts-modal.js";

describe("lustrous-keyboard-shortcuts-modal", () => {
  it("renders non-empty sections using <section>/<dl>/<dt>/<dd> and <lustrous-kbd size='m'>", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousKeyboardShortcutsModal>(
      `<lustrous-keyboard-shortcuts-modal open heading="Keyboard shortcuts" close-label="Close"></lustrous-keyboard-shortcuts-modal>`,
    );
    el.sections = [
      { title: "Unused", rows: [] },
      {
        title: "General",
        rows: [
          { description: "New document", keys: ["⇧", "⌘", "N"] },
          { description: "Search", keys: ["⌘", "K"] },
        ],
      },
      {
        title: "Actions",
        rows: [{ description: "Confirm", keys: ["Enter"] }],
      },
    ];
    await el.updateComplete;
    const dialog = el.shadowRoot!.querySelector("lustrous-dialog")!;
    await dialog.updateComplete;

    const sectionTitles = Array.from(el.shadowRoot!.querySelectorAll(".section-title")).map((n) => n.textContent);
    expect(sectionTitles).toEqual(["General", "Actions"]);

    const terms = Array.from(el.shadowRoot!.querySelectorAll("dt")).map((n) => n.textContent);
    expect(terms).toEqual(["New document", "Search", "Confirm"]);

    const firstDd = el.shadowRoot!.querySelector("dd")!;
    expect(firstDd.getAttribute("dir")).toBe("ltr");
    const firstKbd = firstDd.querySelector<LustrousKbd>("lustrous-kbd")!;
    expect(firstKbd.size).toBe("m");
    await firstKbd.updateComplete;
    expect(Array.from(firstKbd.shadowRoot!.querySelectorAll("kbd")).map((k) => k.textContent)).toEqual(["⇧", "⌘", "N"]);

    const onToggle = vi.fn();
    el.addEventListener("lustrous-toggle", (e) => onToggle(e.detail.open));
    await userEvent.keyboard("{Escape}");
    await dialog.updateComplete;
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it("allows keyboard Tab focus and ArrowDown/PageDown scrolling on overflowing shortcut lists at 1280x480", async () => {
    try {
      await setViewport(1280, 480);
      const el = await fixture<LustrousKeyboardShortcutsModal>(
        `<lustrous-keyboard-shortcuts-modal open dismissible heading="Keyboard shortcuts" close-label="Close"></lustrous-keyboard-shortcuts-modal>`,
      );
      el.sections = [
        {
          title: "Navigation",
          rows: Array.from({ length: 12 }, (_, i) => ({
            description: `Navigate item ${i + 1}`,
            keys: ["⌘", String((i % 9) + 1)],
          })),
        },
        {
          title: "Editing",
          rows: Array.from({ length: 12 }, (_, i) => ({
            description: `Edit action ${i + 1}`,
            keys: ["⇧", "⌘", String.fromCharCode(65 + (i % 26))],
          })),
        },
      ];
      await el.updateComplete;
      const dialog = el.shadowRoot!.querySelector("lustrous-dialog")!;
      await dialog.updateComplete;
      const body = dialog.shadowRoot!.querySelector<HTMLElement>("[part=body]")!;
      await expect.poll(() => body.getAttribute("tabindex")).toBe("0");

      const closeBtn = dialog.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
      closeBtn.focus();
      await userEvent.tab();
      expect(dialog.shadowRoot!.activeElement).toBe(body);

      await userEvent.keyboard("{ArrowDown}{PageDown}");
      await expect.poll(() => body.scrollTop).toBeGreaterThan(0);

      el.open = false;
      await el.updateComplete;
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("defers rendering shortcut sections, <lustrous-dialog>, and <lustrous-kbd> elements while closed", async () => {
    const el = await fixture<LustrousKeyboardShortcutsModal>(
      `<lustrous-keyboard-shortcuts-modal heading="Shortcuts"><button slot="trigger">Open shortcuts</button></lustrous-keyboard-shortcuts-modal>`,
    );
    el.sections = [{ title: "General", rows: [{ description: "Search", keys: ["⌘", "K"] }] }];
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("lustrous-dialog")).toBeNull();
    expect(el.shadowRoot!.querySelectorAll("lustrous-kbd")).toHaveLength(0);
    const trigger = el.querySelector<HTMLButtonElement>("[slot=trigger]")!;
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");

    trigger.click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(el.shadowRoot!.querySelector("lustrous-dialog")).not.toBeNull();
    expect(el.shadowRoot!.querySelectorAll("lustrous-kbd")).toHaveLength(1);
  });

  it("forwards cancelable lustrous-close-request and lustrous-action while isolating slotted child events", async () => {
    const el = await fixture<LustrousKeyboardShortcutsModal>(`
      <lustrous-keyboard-shortcuts-modal open heading="Shortcuts" close-label="Done">
        <lustrous-banner id="slot-banner" heading="Tip" primary-action="Learn" dismissible></lustrous-banner>
      </lustrous-keyboard-shortcuts-modal>
    `);
    el.sections = [{ title: "General", rows: [{ description: "Search", keys: ["⌘", "K"] }] }];
    const banner = el.querySelector<LustrousBanner>("#slot-banner")!;
    await Promise.all([el.updateComplete, banner.updateComplete]);
    const dialog = el.shadowRoot!.querySelector("lustrous-dialog")!;
    await dialog.updateComplete;

    const actions: string[] = [];
    const closeReasons: string[] = [];
    const completed: boolean[] = [];
    let cancelAction = true;
    el.addEventListener("lustrous-action", (e) => {
      actions.push(e.detail.action);
      if (cancelAction) e.preventDefault();
    });
    el.addEventListener("lustrous-close-request", (e) => closeReasons.push(e.detail.reason));
    el.addEventListener("lustrous-open-change-complete", (e) => completed.push(e.detail.open));

    // Slotted banner events must not leak out of <lustrous-keyboard-shortcuts-modal>.
    banner.shadowRoot!.querySelector<HTMLElement>("lustrous-button")!.shadowRoot!.querySelector("button")!.click();
    banner.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button")!.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(actions).toEqual([]);
    expect(closeReasons).toEqual([]);

    // Clicking the modal's own secondary close action forwards cancelable lustrous-action.
    const closeActionBtn = dialog.shadowRoot!.querySelector<HTMLElement>("lustrous-button")!.shadowRoot!.querySelector("button")!;
    closeActionBtn.click();
    await el.updateComplete;
    expect(actions).toEqual(["secondary"]);
    expect(el.open).toBe(true);

    cancelAction = false;
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(closeReasons).toEqual(["escape"]);
    expect(el.open).toBe(false);
    await expect.poll(() => completed).toContain(false);
  });
});
