import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import type { LustrousBottomSheet } from "./lustrous-bottom-sheet.js";
import "./lustrous-bottom-sheet.js";

const sheet = (el: LustrousBottomSheet) => el.shadowRoot!.querySelector<HTMLElement>("[part=sheet]")!;
const handle = (el: LustrousBottomSheet) => el.shadowRoot!.querySelector<HTMLElement>("[part=handle]")!;
const sheetY = (el: LustrousBottomSheet) => parseFloat(sheet(el).style.getPropertyValue("--_lustrous-sheet-y") || "0");
const settle = () => new Promise((r) => setTimeout(r, 350));

async function make(contentHeight: number) {
  await setViewport(400, 800);
  return fixture<LustrousBottomSheet>(
    `<lustrous-bottom-sheet label="Share"><button slot="trigger">Open</button><div style="height: ${contentHeight}px"><button id="first">First</button></div></lustrous-bottom-sheet>`,
  );
}

function drag(el: LustrousBottomSheet, dy: number) {
  const h = handle(el);
  const r = h.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const startY = r.top + r.height / 2;
  h.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, button: 0, clientX: x, clientY: startY, bubbles: true }));
  h.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: x, clientY: startY + dy, bubbles: true }));
  h.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: x, clientY: startY + dy, bubbles: true }));
}

describe("lustrous-bottom-sheet", () => {
  it("opens from the trigger as a bottom-anchored modal sheet", async () => {
    const el = await make(100);
    const dialog = el.shadowRoot!.querySelector("dialog")!;
    expect(dialog.hasAttribute("aria-modal")).toBe(false);

    await userEvent.click(el.querySelector("[slot=trigger]")!);
    await el.updateComplete;
    await settle();
    expect(dialog.matches(":modal")).toBe(true);
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-label")).toBe("Share");
    expect(document.activeElement).toBe(el.querySelector("#first"));
    expect(Math.round(sheet(el).getBoundingClientRect().bottom)).toBe(800);
    expect(css(sheet(el), "border-top-left-radius")).toBe("28px");
    expect(css(sheet(el), "border-bottom-left-radius")).toBe("0px");
    expect(sheetY(el)).toBe(0);
    el.open = false;
    await el.updateComplete;
    expect(dialog.hasAttribute("aria-modal")).toBe(false);
    await expect.poll(() => dialog.open).toBe(false);
  });

  it("peeks tall content at 50%, expands on upward drag, and collapses on downward drag", async () => {
    const el = await make(1200);
    el.open = true;
    await el.updateComplete;
    await settle();
    expect(sheetY(el)).toBeGreaterThan(0);
    expect(800 - (sheet(el).offsetHeight - sheetY(el))).toBe(400);

    drag(el, -100);
    await el.updateComplete;
    expect(el.expanded).toBe(true);
    expect(sheetY(el)).toBe(0);

    drag(el, 120);
    await el.updateComplete;
    expect(el.expanded).toBe(false);
    expect(el.open).toBe(true);
    el.open = false;
    await el.updateComplete;
  });

  it("dispatches cancelable lustrous-close-request with reason 'swipe' when swiped down from peek", async () => {
    const el = await make(100);
    el.open = true;
    await el.updateComplete;
    const onClose = vi.fn();
    el.addEventListener("lustrous-close-request", (e) => onClose(e.detail.reason));

    drag(el, 40);
    await el.updateComplete;
    expect(el.open).toBe(true);

    drag(el, 120);
    await el.updateComplete;
    expect(onClose).toHaveBeenCalledWith("swipe");
    expect(el.open).toBe(false);
  });

  it("opens fully expanded when default-snap-point=1", async () => {
    const el = await make(1200);
    el.defaultSnapPoint = 1;
    el.open = true;
    await el.updateComplete;
    await settle();
    expect(el.expanded).toBe(true);
    expect(sheetY(el)).toBe(0);
    el.open = false;
    await el.updateComplete;
  });

  it("wraps body in lustrous-scrollable-box by default and supports header/footer slots and scrollable=false", async () => {
    await setViewport(400, 800);
    const el = await fixture<LustrousBottomSheet>(
      `<lustrous-bottom-sheet open default-snap-point="1" body-scrim="end"><div slot="header">Header</div><div>Body</div><div slot="footer">Footer</div></lustrous-bottom-sheet>`,
    );
    await el.updateComplete;
    const scrollBox = el.shadowRoot!.querySelector("lustrous-scrollable-box");
    expect(scrollBox).not.toBeNull();
    expect(scrollBox!.getAttribute("scrim")).toBe("end");
    expect(el.shadowRoot!.querySelector<HTMLElement>("[part=header]")!.hidden).toBe(false);
    expect(el.shadowRoot!.querySelector<HTMLElement>("[part=footer]")!.hidden).toBe(false);

    el.scrollable = false;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("lustrous-scrollable-box")).toBeNull();
    el.open = false;
    await el.updateComplete;
  });

  it("unclips resting .sheet-scroll overflow, expands max-height at <=480px, and enables unified scroll at <=400px", async () => {
    try {
      await setViewport(800, 460);
      const el = await fixture<LustrousBottomSheet>(
        `<lustrous-bottom-sheet open default-snap-point="1"><div slot="header">Header</div><div style="height: 600px">Tall body</div><div slot="footer">Footer</div></lustrous-bottom-sheet>`,
      );
      await el.updateComplete;
      await expect.poll(() => css(sheet(el), "max-height")).toBe("452px");

      const sheetScroll = el.shadowRoot!.querySelector<HTMLElement>(".sheet-scroll")!;
      const content = el.shadowRoot!.querySelector<HTMLElement>(".content")!;
      const body = el.shadowRoot!.querySelector<HTMLElement>("[part=body]")!;
      expect(sheetScroll.classList.contains("short-scroll")).toBe(true);
      expect(css(sheet(el), "overflow-y")).toBe("visible");
      expect(css(sheetScroll, "overflow-y")).toBe("visible");
      expect(css(content, "overflow-y")).toBe("hidden");

      await setViewport(800, 380);
      await expect.poll(() => css(sheetScroll, "overflow-y")).toBe("auto");
      expect(css(content, "flex-shrink")).toBe("0");
      expect(css(body, "flex-shrink")).toBe("0");
      await expect.poll(() => sheetScroll.getAttribute("tabindex")).toBe("0");

      await setViewport(800, 460);
      await expect.poll(() => sheetScroll.hasAttribute("tabindex")).toBe(false);

      el.open = false;
      await el.updateComplete;
    } finally {
      await setViewport(400, 800);
    }
  });

  it("applies dialog-role, finalFocus, and emits lustrous-open-change-complete", async () => {
    await setViewport(400, 800);
    const wrap = await fixture<HTMLElement>(
      `<div><button id="after">After</button><lustrous-bottom-sheet dialog-role="alertdialog" label="Confirm"><button>OK</button></lustrous-bottom-sheet></div>`,
    );
    const el = wrap.querySelector<LustrousBottomSheet>("lustrous-bottom-sheet")!;
    const after = wrap.querySelector<HTMLButtonElement>("#after")!;
    el.finalFocus = after;
    const completed: boolean[] = [];
    el.addEventListener("lustrous-open-change-complete", (e) => completed.push(e.detail.open));

    el.open = true;
    await el.updateComplete;
    const dialog = el.shadowRoot!.querySelector("dialog")!;
    expect(dialog.getAttribute("role")).toBe("alertdialog");
    expect(dialog.hasAttribute("data-lustrous-prose-direction-reset")).toBe(true);
    await expect.poll(() => completed).toEqual([true]);

    el.open = false;
    await el.updateComplete;
    expect(dialog.hasAttribute("aria-modal")).toBe(false);
    await expect.poll(() => completed).toEqual([true, false]);
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(after);
  });

  it("ignores Escape when event.defaultPrevented is set by a nested popup (trusted & synthetic with stopPropagation)", async () => {
    await setViewport(400, 800);
    const el = await fixture<LustrousBottomSheet>(`
      <lustrous-bottom-sheet open label="Composer">
        <div>Body</div>
        <div slot="footer"><input id="composer" aria-label="Message" /></div>
      </lustrous-bottom-sheet>
    `);
    await el.updateComplete;
    const composer = el.querySelector<HTMLInputElement>("#composer")!;
    const onCloseReq = vi.fn();
    el.addEventListener("lustrous-close-request", onCloseReq);

    let popupOpen = true;
    composer.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && popupOpen) {
        popupOpen = false;
        e.preventDefault();
      }
    });

    composer.focus();
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(popupOpen).toBe(false);
    expect(el.open).toBe(true);
    expect(el.shadowRoot!.querySelector("dialog")!.open).toBe(true);
    expect(onCloseReq).not.toHaveBeenCalled();

    composer.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { once: true },
    );
    composer.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(onCloseReq).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(onCloseReq).toHaveBeenCalledTimes(1);
    expect(el.open).toBe(false);
  });
});
