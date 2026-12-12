import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import {
  LUSTROUS_STICKY_START_ATTR,
  LUSTROUS_STICKY_START_EVENT,
  notifyStickyStart,
  type LustrousScrollableBox,
} from "./lustrous-scrollable-box.js";
import "./lustrous-scrollable-box.js";

const vp = (el: LustrousScrollableBox) => el.scrollElement;
const tall = `<div style="height: 600px">content</div>`;
const tick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

describe("lustrous-scrollable-box", () => {
  it("becomes focusable and named region when overflowing", async () => {
    const el = await fixture<LustrousScrollableBox>(
      `<lustrous-scrollable-box height="80" label="Logs"><div style="height: 240px">Tall</div></lustrous-scrollable-box>`,
    );
    await expect.poll(() => el.scrollElement.getAttribute("tabindex")).toBe("0");
    expect(el.scrollElement.getAttribute("role")).toBe("region");
    expect(el.scrollElement.getAttribute("aria-label")).toBe("Logs");
  });

  it("applies scrim-size per viewport without leaking into nested scroll boxes", async () => {
    const outer = await fixture<LustrousScrollableBox>(
      `<lustrous-scrollable-box height="100" scrim-size="16">
        <lustrous-scrollable-box id="inner" height="60"><div style="height: 200px">Inner</div></lustrous-scrollable-box>
      </lustrous-scrollable-box>`,
    );
    const inner = outer.querySelector<LustrousScrollableBox>("#inner")!;
    await inner.updateComplete;
    expect(outer.scrollElement.style.getPropertyValue("--_lustrous-scrim-size")).toBe("16px");
    expect(inner.scrollElement.style.getPropertyValue("--_lustrous-scrim-size")).toBe("36px");
  });

  it("supports mobile-scrim-size, overflow-edge-threshold (default 2), and scroll-padding-top/bottom without leaking to nested boxes", async () => {
    try {
      await setViewport(1200, 800);
      const outer = await fixture<LustrousScrollableBox>(
        `<lustrous-scrollable-box height="200" scrim-size="36" mobile-scrim-size="16" scroll-padding-top="12" scroll-padding-bottom="1rem">
          <div style="height: 300px">top</div>
          <lustrous-scrollable-box id="inner" height="100">${tall}</lustrous-scrollable-box>
        </lustrous-scrollable-box>`,
      );
      const inner = outer.querySelector<LustrousScrollableBox>("#inner")!;
      await tick();
      await outer.updateComplete;
      await inner.updateComplete;
      expect(outer.overflowEdgeThreshold).toBe(2);
      expect(getComputedStyle(vp(outer)).getPropertyValue("--_lustrous-scrim-size").trim()).toBe("36px");
      expect(css(vp(outer), "scroll-padding-top")).toBe("12px");
      expect(css(vp(outer), "scroll-padding-bottom")).toBe("16px");
      expect(css(vp(inner), "scroll-padding-top")).toBe("auto");

      await setViewport(400, 800);
      await expect.poll(() => getComputedStyle(vp(outer)).getPropertyValue("--_lustrous-scrim-size").trim()).toBe("16px");
      expect(getComputedStyle(vp(inner)).getPropertyValue("--_lustrous-scrim-size").trim()).toBe("36px");

      // Default 2px edge tolerance snaps scrollTop <= 2 to 0px and hides 2px phantom overflow.
      const tiny = await fixture<LustrousScrollableBox>(
        `<lustrous-scrollable-box height="100"><div style="height: 102px">barely tall</div></lustrous-scrollable-box>`,
      );
      await tick();
      await tiny.updateComplete;
      expect(vp(tiny).classList.contains("scrim-y-both")).toBe(false);

      tiny.overflowEdgeThreshold = 0;
      await expect.poll(() => vp(tiny).classList.contains("scrim-y-both")).toBe(true);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("suppresses top vertical scrim via suppress-start-scrim, data-lustrous-sticky-start, and notifyStickyStart isolated to the nearest scroll box", async () => {
    expect(LUSTROUS_STICKY_START_EVENT).toBe("lustrous-sticky-start");
    expect(LUSTROUS_STICKY_START_ATTR).toBe("data-lustrous-sticky-start");

    const outer = await fixture<LustrousScrollableBox>(
      `<lustrous-scrollable-box height="240">
        <div style="height: 120px">outer top</div>
        <lustrous-scrollable-box id="inner" height="100">
          <div id="sticky-header">Header</div>
          ${tall}
        </lustrous-scrollable-box>
        <div style="height: 200px">outer bottom</div>
      </lustrous-scrollable-box>`,
    );
    const inner = outer.querySelector<LustrousScrollableBox>("#inner")!;
    const header = outer.querySelector<HTMLElement>("#sticky-header")!;
    await tick();
    await outer.updateComplete;
    await inner.updateComplete;

    notifyStickyStart(header, true);
    await inner.updateComplete;
    await outer.updateComplete;
    expect(vp(inner).classList.contains("sticky-start")).toBe(true);
    expect(vp(outer).classList.contains("sticky-start")).toBe(false);

    notifyStickyStart(header, false);
    await inner.updateComplete;
    expect(vp(inner).classList.contains("sticky-start")).toBe(false);

    outer.suppressStartScrim = true;
    await outer.updateComplete;
    expect(vp(outer).classList.contains("sticky-start")).toBe(true);
    outer.suppressStartScrim = false;
    await outer.updateComplete;

    const marked = await fixture<LustrousScrollableBox>(
      `<lustrous-scrollable-box height="100"><div data-lustrous-sticky-start>Pinned</div>${tall}</lustrous-scrollable-box>`,
    );
    await tick();
    await marked.updateComplete;
    expect(vp(marked).classList.contains("sticky-start")).toBe(true);
  });

  it("prunes sticky-start sources that are reparented outside the scroll box on scroll", async () => {
    const el = await fixture<LustrousScrollableBox>(
      `<lustrous-scrollable-box height="120"><div id="sticky-child">Header</div>${tall}</lustrous-scrollable-box>`,
    );
    const child = el.querySelector<HTMLElement>("#sticky-child")!;
    await tick();
    await el.updateComplete;
    notifyStickyStart(child, true);
    await el.updateComplete;
    expect(vp(el).classList.contains("sticky-start")).toBe(true);

    try {
      document.body.append(child);
      vp(el).dispatchEvent(new Event("scroll"));
      await el.updateComplete;
      expect(vp(el).classList.contains("sticky-start")).toBe(false);
    } finally {
      child.remove();
    }
  });

  it("suppresses vertical scrim masks below 480px viewport height while keeping horizontal scrim", async () => {
    try {
      await setViewport(400, 440);
      const yOnly = await fixture<LustrousScrollableBox>(`<lustrous-scrollable-box height="150">${tall}</lustrous-scrollable-box>`);
      const xy = await fixture<LustrousScrollableBox>(
        `<lustrous-scrollable-box width="150" height="150" overflow="auto"><div style="width: 500px; height: 500px">grid</div></lustrous-scrollable-box>`,
      );
      await tick();
      await yOnly.updateComplete;
      await xy.updateComplete;
      await expect.poll(() => css(vp(yOnly), "mask-image")).toBe("none");
      expect(css(vp(xy), "mask-image")).not.toBe("none");
      expect(css(vp(xy), "mask-image")).not.toContain("to bottom");
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("computes horizontal scrim direction for inherited RTL/LTR and explicit host dir override", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-scrollable-box id="ltr" width="200" overflow-x="auto" overflow-y="hidden"><div style="width: 600px">wide</div></lustrous-scrollable-box>
        <div dir="rtl">
          <lustrous-scrollable-box id="rtl" width="200" overflow-x="auto" overflow-y="hidden"><div style="width: 600px">wide</div></lustrous-scrollable-box>
          <lustrous-scrollable-box id="override-ltr" dir="ltr" width="200" overflow-x="auto" overflow-y="hidden"><div style="width: 600px">wide</div></lustrous-scrollable-box>
        </div>
      </div>
    `);
    const ltr = wrap.querySelector<LustrousScrollableBox>("#ltr")!;
    const rtl = wrap.querySelector<LustrousScrollableBox>("#rtl")!;
    const overrideLtr = wrap.querySelector<LustrousScrollableBox>("#override-ltr")!;
    await Promise.all([ltr.updateComplete, rtl.updateComplete, overrideLtr.updateComplete]);
    expect(getComputedStyle(vp(ltr)).getPropertyValue("--_x-dir").trim()).toBe("right");
    expect(getComputedStyle(vp(rtl)).getPropertyValue("--_x-dir").trim()).toBe("left");
    expect(getComputedStyle(vp(overrideLtr)).getPropertyValue("--_x-dir").trim()).toBe("right");
    ltr.setAttribute("dir", "rtl");
    await ltr.updateComplete;
    expect(getComputedStyle(vp(ltr)).getPropertyValue("--_x-dir").trim()).toBe("left");
  });

  it("paints focus-ring (outset/inset) on the outer host when the viewport matches :focus-visible while keeping viewport outline none", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 24px">
        <button id="before">Before</button>
        <lustrous-scrollable-box id="inset" height="120" focus-ring="inset" label="Inset region">
          <div style="height: 400px"><button id="inner-btn">Inner</button></div>
        </lustrous-scrollable-box>
        <lustrous-scrollable-box id="outset" height="120" focus-ring label="Outset region">
          ${tall}
        </lustrous-scrollable-box>
        <lustrous-scrollable-box id="off" height="120" focus-ring="false" label="Off region">
          ${tall}
        </lustrous-scrollable-box>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const inset = wrap.querySelector<LustrousScrollableBox>("#inset")!;
    const outset = wrap.querySelector<LustrousScrollableBox>("#outset")!;
    const off = wrap.querySelector<LustrousScrollableBox>("#off")!;
    await tick();
    await Promise.all([inset.updateComplete, outset.updateComplete, off.updateComplete]);

    expect(inset.focusRing).toBe("inset");
    expect(outset.focusRing).toBe(true);
    expect(off.focusRing).toBe(false);

    // Tab from #before into #inset's scrollable viewport: ring renders on the host, not the masked viewport.
    before.focus();
    await userEvent.tab();
    expect(inset.shadowRoot!.activeElement).toBe(vp(inset));
    expect(css(vp(inset), "outline-style")).toBe("none");
    expect(css(inset, "outline-style")).toBe("solid");
    expect(css(inset, "--lustrous-focus-ring-width")).toBe("2.5px");
    expect(parseFloat(css(inset, "outline-width"))).toBeGreaterThanOrEqual(2);
    expect(css(inset, "--lustrous-focus-ring-inset-offset")).toBe("-2.5px");
    expect(parseFloat(css(inset, "outline-offset"))).toBeLessThanOrEqual(-2);

    // Token overrides apply directly with no hardcoded fallbacks.
    inset.style.setProperty("--lustrous-focus-ring-width", "4px");
    inset.style.setProperty("--lustrous-focus-ring-inset-offset", "-4px");
    expect(css(inset, "outline-width")).toBe("4px");
    expect(css(inset, "outline-offset")).toBe("-4px");

    // Tabbing into a child button inside the scroll area clears the host ring.
    await userEvent.tab();
    expect(document.activeElement?.id).toBe("inner-btn");
    expect(css(inset, "outline-style")).toBe("none");

    // Tabbing into #outset paints the outset ring on the host (2px offset) while viewport stays outline: none.
    await userEvent.tab();
    expect(outset.shadowRoot!.activeElement).toBe(vp(outset));
    expect(css(vp(outset), "outline-style")).toBe("none");
    expect(css(outset, "outline-style")).toBe("solid");
    expect(parseFloat(css(outset, "outline-width"))).toBeGreaterThanOrEqual(2);
    expect(css(outset, "outline-offset")).toBe("2px");

    // Tabbing into #off (focus-ring="false") paints no focus ring on either host or viewport.
    await userEvent.tab();
    expect(off.shadowRoot!.activeElement).toBe(vp(off));
    expect(css(off, "outline-style")).toBe("none");
    expect(css(vp(off), "outline-style")).toBe("none");

    // Forced-colors rule switches the host ring to Highlight.
    const rules = inset.shadowRoot!.adoptedStyleSheets
      .flatMap((s) => [...s.cssRules].map((r) => r.cssText))
      .join("\n")
      .toLowerCase();
    expect(rules).toContain("forced-colors: active");
    expect(rules).toContain("outline-color: highlight");
  });
});
