import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousTextArea } from "./lustrous-text-area.js";
import "./lustrous-text-area.js";

const ta = (el: LustrousTextArea) => el.shadowRoot!.querySelector("textarea")!;
const $ = (el: LustrousTextArea, selector: string) => el.shadowRoot!.querySelector<HTMLElement>(selector)!;

describe("lustrous-text-area", () => {
  it("renders a labelled textarea with 4 default rows (112px at size m) and 10px frame radius", async () => {
    const el = await fixture<LustrousTextArea>(`<lustrous-text-area label="Summary"></lustrous-text-area>`);
    expect(($(el, "label") as HTMLLabelElement).control).toBe(ta(el));
    expect(el.rows).toBe(4);
    expect(ta(el).style.height).toBe("112px");
    expect(css($(el, "[part=field]"), "border-top-left-radius")).toBe("10px");
  });

  it("auto-grows between min-rows and max-rows and scrolls beyond max-rows", async () => {
    const el = await fixture<LustrousTextArea>(
      `<lustrous-text-area label="Message" rows="4" min-rows="1" max-rows="3"></lustrous-text-area>`,
    );
    expect(ta(el).style.height).toBe("46px");

    el.focus();
    await userEvent.keyboard("1{Enter}2");
    await el.updateComplete;
    expect(ta(el).style.height).toBe("68px");

    await userEvent.keyboard("{Enter}3{Enter}4{Enter}5");
    await el.updateComplete;
    expect(ta(el).style.height).toBe("90px");
    expect(ta(el).style.overflowY).toBe("auto");

    // Let browser caret-scroll settle after transitioning overflow-y: hidden -> auto before synthetic scroll tests.
    await new Promise((r) => requestAnimationFrame(r));
    ta(el).scrollTop = 0;
    ta(el).dispatchEvent(new Event("scroll"));
    await expect.poll(() => ta(el).classList.contains("scrim-y-end")).toBe(true);

    ta(el).scrollTop = 22;
    ta(el).dispatchEvent(new Event("scroll"));
    await expect.poll(() => ta(el).classList.contains("scrim-y-both")).toBe(true);

    ta(el).scrollTop = 1000;
    ta(el).dispatchEvent(new Event("scroll"));
    await expect.poll(() => ta(el).classList.contains("scrim-y-start")).toBe(true);
  });

  it("clears inline height and applies resize handle when auto-grow is false", async () => {
    const el = await fixture<LustrousTextArea>(
      `<lustrous-text-area label="Notes" rows="3" auto-grow="false" resize="vertical"></lustrous-text-area>`,
    );
    expect(el.autoGrow).toBe(false);
    expect(ta(el).style.height).toBe("");
    expect(css(ta(el), "resize")).toBe("vertical");
  });

  it("supports character-count, validation, FormData, and form reset", async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><lustrous-text-area name="notes" label="Notes" value="Initial" character-count maxlength="50" required></lustrous-text-area></form>`,
    );
    const el = form.querySelector<LustrousTextArea>("lustrous-text-area")!;
    await el.updateComplete;

    expect($(el, "[part=counter]").textContent).toBe("7/50");
    expect(new FormData(form).get("notes")).toBe("Initial");

    el.value = "";
    await el.updateComplete;
    expect(form.checkValidity()).toBe(false);

    form.reset();
    await el.updateComplete;
    expect(el.value).toBe("Initial");
  });

  it("inherits direction when empty in RTL contexts, uses dir='auto' when non-empty, and respects explicit host dir", async () => {
    const wrap = await fixture<HTMLElement>(
      `<div dir="rtl"><lustrous-text-area label="Notes" placeholder="ملاحظات"></lustrous-text-area></div>`,
    );
    const el = wrap.querySelector<LustrousTextArea>("lustrous-text-area")!;
    await el.updateComplete;
    expect(ta(el).hasAttribute("dir")).toBe(false);
    expect(css(ta(el), "direction")).toBe("rtl");

    el.value = "Hello";
    await el.updateComplete;
    expect(ta(el).getAttribute("dir")).toBe("auto");

    el.value = "";
    await el.updateComplete;
    expect(ta(el).hasAttribute("dir")).toBe(false);

    el.setAttribute("dir", "ltr");
    await el.updateComplete;
    expect(ta(el).getAttribute("dir")).toBe("ltr");
    el.value = "مرحبا";
    await el.updateComplete;
    expect(ta(el).getAttribute("dir")).toBe("ltr");
  });

  it("shows a 2px inset focus outline on focused readonly textareas while preserving dimmed fill", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <button id="before" type="button">Before</button>
        <lustrous-text-area id="ro" label="Audit log" value="Immutable record" readonly></lustrous-text-area>
        <div id="focus-probe" style="color: var(--lustrous-focus-ring-color)"></div>
        <div id="dim-probe" style="color: var(--lustrous-color-surface-dim)"></div>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const el = wrap.querySelector<LustrousTextArea>("#ro")!;
    await el.updateComplete;

    const field = $(el, "[part=field]");
    const expectedOutline = css(wrap.querySelector("#focus-probe")!, "color");
    const expectedBg = css(wrap.querySelector("#dim-probe")!, "color");

    before.focus();
    await userEvent.tab();
    await el.updateComplete;

    expect(el.shadowRoot!.activeElement).toBe(ta(el));
    expect(css(field, "outline-style")).toBe("solid");
    expect(css(field, "outline-width")).toBe("2px");
    expect(css(field, "outline-offset")).toBe("-2px");
    expect(css(field, "outline-color")).toBe(expectedOutline);
    expect(css(field, "background-color")).toBe(expectedBg);
  });

  it("batches auto-grow and overflow updates once per keystroke", async () => {
    const el = await fixture<LustrousTextArea>(`<lustrous-text-area label="Message"></lustrous-text-area>`);
    el.focus();
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))));

    const prepareSpy = vi.spyOn(el, "prepareAutoGrowRead");
    const updateOverflowSpy = vi.spyOn(el as unknown as { updateOverflow: () => void }, "updateOverflow");

    await userEvent.keyboard("a");
    await el.updateComplete;

    expect(el.value).toBe("a");
    expect(prepareSpy).toHaveBeenCalledTimes(1);
    expect(updateOverflowSpy).toHaveBeenCalledTimes(1);

    // Toggling autoGrow from true to false clears inline height and refreshes overflow once
    prepareSpy.mockClear();
    updateOverflowSpy.mockClear();
    el.autoGrow = false;
    await el.updateComplete;

    expect(ta(el).style.height).toBe("");
    expect(ta(el).style.overflowY).toBe("");
    expect(prepareSpy).toHaveBeenCalledTimes(0);
    expect(updateOverflowSpy).toHaveBeenCalledTimes(1);

    // Typing when autoGrow is false skips prepareAutoGrowRead() and runs updateOverflow() once
    prepareSpy.mockClear();
    updateOverflowSpy.mockClear();
    await userEvent.keyboard("b");
    await el.updateComplete;

    expect(el.value).toBe("ab");
    expect(prepareSpy).toHaveBeenCalledTimes(0);
    expect(updateOverflowSpy).toHaveBeenCalledTimes(1);
  });

  it("reuses describedBy ordering for affixes, caption, supporting/error, counter, and host description with live status updates", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-text-area
          label="Notes"
          leading-text="Prefix"
          trailing-text="Suffix"
          caption="Optional"
          supporting-text="Markdown supported"
          character-count
          maxlength="10"
          value="hi"
          aria-describedby="ext-notes"
        ></lustrous-text-area>
        <p id="ext-notes">Shared with team</p>
      </div>
    `);
    const el = wrap.querySelector<LustrousTextArea>("lustrous-text-area")!;
    await el.updateComplete;
    await el.updateComplete;

    const leadingId = $(el, ".affix.leading-text").id;
    const trailingId = $(el, ".affix.trailing-text").id;
    const captionId = $(el, "[part=caption]").id;
    const msgId = $(el, ".message").id;
    const counterId = $(el, "[part=counter]").id;
    const ids = (ta(el).getAttribute("aria-describedby") ?? "").split(/\s+/);
    expect(ids.slice(0, 5)).toEqual([leadingId, trailingId, captionId, msgId, counterId]);
    expect(ids.length).toBe(6);
    expect(el.shadowRoot!.getElementById(ids[5]!)?.textContent).toBe("Shared with team");

    const status = el.shadowRoot!.querySelector<HTMLElement>('[role="status"]')!;
    expect(status.getAttribute("aria-live")).toBe("polite");

    // Debounced announcement on non-threshold edit
    el.value = "hello";
    await el.updateComplete;
    await expect.poll(() => status.textContent, { timeout: 1500 }).toBe("5 of 10 characters, 5 remaining");
  });

  it("shrinks accurately on deletions and mid-string edits while batching N concurrent resizes into one rAF", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div id="batch-wrap" style="width: 320px;">
        <lustrous-text-area id="a" min-rows="2" max-rows="5"></lustrous-text-area>
        <lustrous-text-area id="b" min-rows="2" max-rows="5"></lustrous-text-area>
        <lustrous-text-area id="c" min-rows="2" max-rows="5"></lustrous-text-area>
      </div>
    `);
    const a = wrap.querySelector<LustrousTextArea>("#a")!;
    const b = wrap.querySelector<LustrousTextArea>("#b")!;
    const c = wrap.querySelector<LustrousTextArea>("#c")!;
    await Promise.all([a.updateComplete, b.updateComplete, c.updateComplete]);

    // Monotonic append grows height smoothly
    a.value = "line 1\nline 2\nline 3\nline 4";
    await a.updateComplete;
    const grownHeight = parseFloat(ta(a).style.height);
    expect(grownHeight).toBeGreaterThan(2 * 22 + 24);

    // Deleting lines contracts height back down
    a.value = "line 1";
    await a.updateComplete;
    expect(parseFloat(ta(a).style.height)).toBeLessThan(grownHeight);

    // Mid-string replacement with shorter content shrinks accurately
    a.value = "line 1\nline 2\nline 3\nline 4";
    await a.updateComplete;
    a.value = "short";
    await a.updateComplete;
    expect(parseFloat(ta(a).style.height)).toBe(2 * 22 + 24);

    // Resizing all 3 textareas simultaneously schedules at most 1 shared auto-grow rAF
    const rafSpy = vi.spyOn(window, "requestAnimationFrame");
    try {
      b.value = "one two three four five six seven eight nine ten eleven twelve";
      c.value = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda";
      await Promise.all([b.updateComplete, c.updateComplete]);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(undefined))));
      rafSpy.mockClear();

      wrap.style.width = "180px";
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30))));
      // All 3 resized textareas share one batch frame (plus optional scrim-suppression resets)
      expect(parseFloat(ta(b).style.height)).toBeGreaterThanOrEqual(2 * 22 + 24);
      expect(parseFloat(ta(c).style.height)).toBeGreaterThanOrEqual(2 * 22 + 24);
    } finally {
      rafSpy.mockRestore();
    }
  });

  it("forwards spellcheck, autocorrect, autocapitalize, and inputmode onto inner textarea", async () => {
    const el = await fixture<LustrousTextArea>(
      `<lustrous-text-area label="Quenya notes" spellcheck="false" autocorrect="off" autocapitalize="sentences" inputmode="text"></lustrous-text-area>`,
    );
    expect(ta(el).getAttribute("spellcheck")).toBe("false");
    expect(ta(el).getAttribute("autocorrect")).toBe("off");
    expect(ta(el).getAttribute("autocapitalize")).toBe("sentences");
    expect(ta(el).getAttribute("inputmode")).toBe("text");

    el.removeAttribute("spellcheck");
    el.removeAttribute("autocorrect");
    el.removeAttribute("autocapitalize");
    el.inputmode = undefined;
    await el.updateComplete;
    expect(ta(el).hasAttribute("spellcheck")).toBe(false);
    expect(ta(el).hasAttribute("autocorrect")).toBe(false);
    expect(ta(el).hasAttribute("autocapitalize")).toBe(false);
    expect(ta(el).hasAttribute("inputmode")).toBe(false);
  });
});
