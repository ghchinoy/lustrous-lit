import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import type { LustrousModal } from "../lustrous-modal/lustrous-modal.js";
import "../lustrous-modal/lustrous-modal.js";
import type { LustrousPopover } from "../lustrous-popover/lustrous-popover.js";
import "../lustrous-popover/lustrous-popover.js";
import type { LustrousSidePanel } from "../lustrous-side-panel/lustrous-side-panel.js";
import "../lustrous-side-panel/lustrous-side-panel.js";
import type { LustrousSearchBar } from "./lustrous-search-bar.js";
import "./lustrous-search-bar.js";

const input = (el: LustrousSearchBar) => el.shadowRoot!.querySelector("input")!;

describe("lustrous-search-bar", () => {
  it("renders a pill search input with decorative leading search icon and accessible name", async () => {
    const el = await fixture<LustrousSearchBar>(`<lustrous-search-bar></lustrous-search-bar>`);
    const surface = el.shadowRoot!.querySelector<HTMLElement>("[part=surface]")!;
    expect(css(surface, "height")).toBe("44px");
    expect(css(surface, "border-top-left-radius")).toBe("9999px");
    expect(input(el).type).toBe("search");
    expect(input(el).getAttribute("aria-label")).toBe("Search");

    const svg = el.shadowRoot!.querySelector<SVGElement>(".lead svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows clear button when non-empty, submits lustrous-search { value } on Enter, and clears on non-empty Escape while propagating when empty", async () => {
    const el = await fixture<LustrousSearchBar>(`<lustrous-search-bar aria-label="Search docs"></lustrous-search-bar>`);
    const onSearch = vi.fn();
    const onClear = vi.fn();
    el.addEventListener("lustrous-search", (e) => onSearch(e.detail.value));
    el.addEventListener("lustrous-clear", onClear);

    expect(el.shadowRoot!.querySelector("lustrous-icon-button")).toBeNull();

    el.focus();
    await userEvent.keyboard("tokens{Enter}");
    await el.updateComplete;
    expect(el.value).toBe("tokens");
    expect(onSearch).toHaveBeenCalledWith("tokens");

    const clearBtn = el.shadowRoot!.querySelector("lustrous-icon-button")!;
    expect(clearBtn).toBeTruthy();
    expect(clearBtn.getAttribute("icon")).toBe("close");
    expect(clearBtn.getAttribute("size")).toBe("s");

    // First Escape clears the query and keeps focus in the input
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.value).toBe("");
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot!.activeElement).toBe(input(el));

    // Second Escape when empty keeps focus on the input and leaves defaultPrevented false
    let emptyEscapeDefaultPrevented: boolean | undefined;
    const onDocKeydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") emptyEscapeDefaultPrevented = e.defaultPrevented;
    };
    document.addEventListener("keydown", onDocKeydown);
    try {
      await userEvent.keyboard("{Escape}");
      await el.updateComplete;
    } finally {
      document.removeEventListener("keydown", onDocKeydown);
    }
    expect(el.shadowRoot!.activeElement).toBe(input(el));
    expect(emptyEscapeDefaultPrevented).toBe(false);
  });

  it("ignores Escape during IME composition and when disabled", async () => {
    const el = await fixture<LustrousSearchBar>(
      `<lustrous-search-bar value="hello" aria-label="Search"></lustrous-search-bar>`,
    );
    el.focus();

    const composingEvent = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      composed: true,
      cancelable: true,
      isComposing: true,
    });
    input(el).dispatchEvent(composingEvent);
    await el.updateComplete;
    expect(el.value).toBe("hello");
    expect(composingEvent.defaultPrevented).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(input(el));

    el.disabled = true;
    await el.updateComplete;
    const disabledEvent = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    input(el).dispatchEvent(disabledEvent);
    await el.updateComplete;
    expect(el.value).toBe("hello");
    expect(disabledEvent.defaultPrevented).toBe(false);
  });

  it("clears first then dismisses a parent lustrous-modal on subsequent empty Escape", async () => {
    const modal = await fixture<LustrousModal>(
      `<lustrous-modal open label="Search modal">
        <lustrous-search-bar value="tokens" aria-label="Search in modal"></lustrous-search-bar>
      </lustrous-modal>`,
    );
    const search = modal.querySelector<LustrousSearchBar>("lustrous-search-bar")!;
    await modal.updateComplete;
    await search.updateComplete;

    const onCloseRequest = vi.fn();
    modal.addEventListener("lustrous-close-request", (e) => {
      if (e.target === modal) onCloseRequest(e.detail.reason);
    });

    search.focus();
    expect(search.shadowRoot!.activeElement).toBe(input(search));

    // First Escape clears the non-empty query without closing the modal
    await userEvent.keyboard("{Escape}");
    await search.updateComplete;
    await modal.updateComplete;
    expect(search.value).toBe("");
    expect(modal.open).toBe(true);
    expect(onCloseRequest).not.toHaveBeenCalled();
    expect(search.shadowRoot!.activeElement).toBe(input(search));

    // Second Escape on empty input propagates and closes the modal
    await userEvent.keyboard("{Escape}");
    await modal.updateComplete;
    expect(onCloseRequest).toHaveBeenCalledWith("escape");
    expect(modal.open).toBe(false);
  });

  it("clears first then dismisses a parent lustrous-popover on subsequent empty Escape", async () => {
    const popover = await fixture<LustrousPopover>(
      `<lustrous-popover open>
        <button slot="trigger" type="button">Open search</button>
        <div slot="content">
          <lustrous-search-bar value="tokens" aria-label="Search in popover"></lustrous-search-bar>
        </div>
      </lustrous-popover>`,
    );
    const search = popover.querySelector<LustrousSearchBar>("lustrous-search-bar")!;
    await popover.updateComplete;
    await search.updateComplete;

    search.focus();
    expect(search.shadowRoot!.activeElement).toBe(input(search));

    // First Escape clears the query and keeps the popover open
    await userEvent.keyboard("{Escape}");
    await search.updateComplete;
    await popover.updateComplete;
    expect(search.value).toBe("");
    expect(popover.open).toBe(true);
    expect(search.shadowRoot!.activeElement).toBe(input(search));

    // Second Escape on empty input propagates and dismisses the popover
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => popover.open).toBe(false);
  });

  it("clears first then requests close on a parent split lustrous-side-panel on subsequent empty Escape", async () => {
    const panel = await fixture<LustrousSidePanel>(
      `<lustrous-side-panel open presentation="split" label="Filters">
        <lustrous-search-bar value="tokens" aria-label="Search in panel"></lustrous-search-bar>
      </lustrous-side-panel>`,
    );
    const search = panel.querySelector<LustrousSearchBar>("lustrous-search-bar")!;
    await panel.updateComplete;
    await search.updateComplete;

    const onCloseRequest = vi.fn(() => {
      panel.open = false;
    });
    panel.addEventListener("lustrous-close-request", onCloseRequest);

    search.focus();
    expect(search.shadowRoot!.activeElement).toBe(input(search));

    // First Escape clears the query and keeps the side panel open with focus inside
    await userEvent.keyboard("{Escape}");
    await search.updateComplete;
    await panel.updateComplete;
    expect(search.value).toBe("");
    expect(panel.open).toBe(true);
    expect(onCloseRequest).not.toHaveBeenCalled();
    expect(search.shadowRoot!.activeElement).toBe(input(search));

    // Second Escape on empty input keeps focusInside() true and requests close on the split panel
    await userEvent.keyboard("{Escape}");
    await panel.updateComplete;
    expect(onCloseRequest).toHaveBeenCalledTimes(1);
    expect(panel.open).toBe(false);
  });

  it("clears via the clear icon button and participates in FormData / reset", async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><lustrous-search-bar name="q" value="initial" aria-label="Query"></lustrous-search-bar></form>`,
    );
    const el = form.querySelector<LustrousSearchBar>("lustrous-search-bar")!;
    await el.updateComplete;
    expect(new FormData(form).get("q")).toBe("initial");

    const clearBtn = el.shadowRoot!.querySelector("lustrous-icon-button")!;
    await userEvent.click(clearBtn);
    await el.updateComplete;
    expect(el.value).toBe("");
    expect(new FormData(form).get("q")).toBe("");
    expect(el.shadowRoot!.activeElement).toBe(input(el));

    form.reset();
    await el.updateComplete;
    expect(el.value).toBe("initial");
  });

  it("omits dir=auto while empty for RTL placeholder alignment and enforces 44px mobile height on size=s", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousSearchBar>(
      `<lustrous-search-bar size="s" placeholder="Search"></lustrous-search-bar>`,
    );
    const surface = el.shadowRoot!.querySelector<HTMLElement>("[part=surface]")!;
    expect(input(el).hasAttribute("dir")).toBe(false);
    expect(css(surface, "height")).toBe("36px");

    el.value = "hello";
    await el.updateComplete;
    expect(input(el).getAttribute("dir")).toBe("auto");

    await setViewport(400, 800);
    await expect.poll(() => parseFloat(css(surface, "height"))).toBeGreaterThanOrEqual(44);
    await setViewport(1200, 800);
  });

  it("forwards spellcheck, autocorrect, autocapitalize, autocomplete, and inputmode while preserving defaults", async () => {
    const el = await fixture<LustrousSearchBar>(`<lustrous-search-bar placeholder="Search lexicon"></lustrous-search-bar>`);
    expect(input(el).getAttribute("autocomplete")).toBe("off");
    expect(input(el).hasAttribute("spellcheck")).toBe(false);
    expect(input(el).hasAttribute("autocorrect")).toBe(false);
    expect(input(el).hasAttribute("autocapitalize")).toBe(false);
    expect(input(el).hasAttribute("inputmode")).toBe(false);

    el.setAttribute("spellcheck", "false");
    el.setAttribute("autocorrect", "off");
    el.setAttribute("autocapitalize", "none");
    el.inputmode = "search";
    el.autocomplete = "on";
    await el.updateComplete;
    expect(input(el).getAttribute("spellcheck")).toBe("false");
    expect(input(el).getAttribute("autocorrect")).toBe("off");
    expect(input(el).getAttribute("autocapitalize")).toBe("none");
    expect(input(el).getAttribute("inputmode")).toBe("search");
    expect(input(el).getAttribute("autocomplete")).toBe("on");

    el.removeAttribute("spellcheck");
    el.removeAttribute("autocorrect");
    el.removeAttribute("autocapitalize");
    await el.updateComplete;
    expect(input(el).hasAttribute("spellcheck")).toBe(false);
    expect(input(el).hasAttribute("autocorrect")).toBe(false);
    expect(input(el).hasAttribute("autocapitalize")).toBe(false);
  });
});
