import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import "../lustrous-prose-text/lustrous-prose-text.js";
import { lustrousTextShimmer, type LustrousText } from "./lustrous-text.js";
import "./lustrous-text.js";

describe("lustrous-text", () => {
  it("applies typography variants and reflects host role='heading' + aria-level for levels 1-6 without duplicates", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <lustrous-text variant="display-small" heading="1">Level 1</lustrous-text>
        <lustrous-text variant="headline-medium" heading="2">Level 2</lustrous-text>
        <lustrous-text variant="headline-small" heading="3">Level 3</lustrous-text>
        <lustrous-text variant="body-large-emphasized" heading="4">Level 4</lustrous-text>
        <lustrous-text variant="body-medium-emphasized" heading="5">Level 5</lustrous-text>
        <lustrous-text variant="body-small-emphasized" heading="6">Level 6</lustrous-text>
      </div>
    `);
    const headings = [...wrap.querySelectorAll<LustrousText>("lustrous-text")];
    await Promise.all(headings.map((h) => h.updateComplete));

    for (let i = 0; i < headings.length; i++) {
      const level = i + 1;
      const el = headings[i];
      expect(css(el, "display")).toBe("block");
      expect(el.getAttribute("role")).toBe("heading");
      expect(el.getAttribute("aria-level")).toBe(String(level));
      expect(el.internals?.role).toBe("heading");
      expect(el.internals?.ariaLevel).toBe(String(level));
      await expect.element(page.getByRole("heading", { level, name: `Level ${level}` })).toBeVisible();
    }

    // Exactly 6 heading nodes in the accessibility tree — no duplicate shadow headings.
    expect(page.getByRole("heading").elements()).toHaveLength(6);
  });

  it("updates and clears host role/aria-level dynamically, ignores invalid levels, and preserves custom roles", async () => {
    const el = await fixture<LustrousText>(`<lustrous-text heading="2">Section</lustrous-text>`);
    expect(el.getAttribute("role")).toBe("heading");
    expect(el.getAttribute("aria-level")).toBe("2");
    await expect.element(page.getByRole("heading", { level: 2, name: "Section" })).toBeVisible();

    el.heading = 4;
    await el.updateComplete;
    expect(el.getAttribute("role")).toBe("heading");
    expect(el.getAttribute("aria-level")).toBe("4");
    expect(el.internals?.ariaLevel).toBe("4");
    await expect.element(page.getByRole("heading", { level: 4, name: "Section" })).toBeVisible();

    el.heading = undefined;
    await el.updateComplete;
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.hasAttribute("aria-level")).toBe(false);
    expect(el.internals?.role).toBeNull();
    expect(el.internals?.ariaLevel).toBeNull();
    expect(page.getByRole("heading").elements()).toHaveLength(0);

    // Out-of-range levels do not emit invalid ARIA attributes.
    el.setAttribute("heading", "7");
    await el.updateComplete;
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.hasAttribute("aria-level")).toBe(false);

    // Consumer-authored non-heading roles are preserved.
    const status = await fixture<LustrousText>(`<lustrous-text role="status">Saved</lustrous-text>`);
    expect(status.getAttribute("role")).toBe("status");
    expect(status.hasAttribute("aria-level")).toBe(false);

    const presentational = await fixture<LustrousText>(`<lustrous-text heading="2" role="presentation">Decor</lustrous-text>`);
    expect(presentational.getAttribute("role")).toBe("presentation");
    expect(presentational.hasAttribute("aria-level")).toBe(false);
    expect(presentational.internals?.role).toBeNull();
  });

  it("resolves aria-labelledby references targeting a <lustrous-text heading> host and propagates to <lustrous-prose-text>", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <section aria-labelledby="cluster-heading">
          <lustrous-text id="cluster-heading" variant="headline-small" heading="2">Cluster Health</lustrous-text>
          <p>All regions operational.</p>
        </section>
        <lustrous-prose-text variant="headline-small" heading="3">Multilingual Section</lustrous-prose-text>
      </div>
    `);
    const heading = wrap.querySelector<LustrousText>("#cluster-heading")!;
    const prose = wrap.querySelector<LustrousText>("lustrous-prose-text")!;
    await Promise.all([heading.updateComplete, prose.updateComplete]);

    await expect.element(page.getByRole("region", { name: "Cluster Health" })).toBeVisible();
    await expect.element(page.getByRole("heading", { level: 2, name: "Cluster Health" })).toBeVisible();

    expect(prose.getAttribute("role")).toBe("heading");
    expect(prose.getAttribute("aria-level")).toBe("3");
    await expect.element(page.getByRole("heading", { level: 3, name: "Multilingual Section" })).toBeVisible();
  });

  it("applies RTL-aware background-clip shimmer and disables it under reduced-motion and forced-colors", async () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wrap = await fixture<HTMLElement>(
      `<div><lustrous-text id="ltr" shimmer>Thinking…</lustrous-text><lustrous-text id="rtl" dir="rtl" shimmer>חושב…</lustrous-text></div>`,
    );
    const ltr = wrap.querySelector<LustrousText>("#ltr")!;
    const rtl = wrap.querySelector<LustrousText>("#rtl")!;
    await Promise.all([ltr.updateComplete, rtl.updateComplete]);

    expect(ltr.shimmer).toBe(true);
    expect(ltr.hasAttribute("shimmer")).toBe(true);
    const ltrInner = ltr.shadowRoot!.querySelector<HTMLElement>(".shimmer-inner")!;
    const rtlInner = rtl.shadowRoot!.querySelector<HTMLElement>(".shimmer-inner")!;
    expect(ltrInner).toBeTruthy();
    expect(rtlInner).toBeTruthy();

    if (!reduced) {
      expect(css(ltrInner, "animation-name")).toBe("lustrous-text-shimmer-sweep");
      expect(css(ltrInner, "animation-duration")).toBe("2s");
      expect(css(ltrInner, "animation-delay")).toBe("-0.4s");
      expect(css(ltrInner, "animation-iteration-count")).toBe("infinite");
      expect(css(ltrInner, "background-image")).toContain("linear-gradient");
      expect(css(ltrInner, "background-size")).toBe("260% 100%");
      expect(css(ltrInner, "background-repeat")).toBe("no-repeat");
      expect(css(ltrInner, "background-clip")).toBe("text");
      expect(css(rtlInner, "animation-name")).toBe("lustrous-text-shimmer-sweep-rtl");
    } else {
      expect(css(ltrInner, "animation-name")).toBe("none");
      expect(css(ltrInner, "background-image")).toBe("none");
    }

    // Verify both reduced-motion and forced-colors media blocks explicitly reset animation, gradient, and clip.
    for (const query of ["prefers-reduced-motion: reduce", "forced-colors: active"]) {
      const mediaRules = ltr.shadowRoot!.adoptedStyleSheets
        .flatMap((sheet) => [...sheet.cssRules])
        .filter(
          (r): r is CSSMediaRule =>
            r instanceof CSSMediaRule && (r.conditionText ?? r.media.mediaText).toLowerCase().includes(query),
        )
        .flatMap((m) => [...m.cssRules])
        .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
      const shimmerGuard = mediaRules.find((r) => r.selectorText.includes(".shimmer-inner"));
      expect(shimmerGuard, query).toBeTruthy();
      expect(shimmerGuard!.style.animationName.toLowerCase(), query).toBe("none");
      expect(shimmerGuard!.style.backgroundImage.toLowerCase(), query).toBe("none");
      expect(shimmerGuard!.cssText.toLowerCase(), query).toContain("background-clip: border-box");
    }

    // Turning off shimmer removes the attribute and inner wrapper.
    ltr.shimmer = false;
    await ltr.updateComplete;
    expect(ltr.hasAttribute("shimmer")).toBe(false);
    expect(ltr.shadowRoot!.querySelector(".shimmer-inner")).toBeNull();
  });

  it("exports lustrousTextShimmer CSS helper for non-<lustrous-text> hosts", async () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const host = await fixture<HTMLDivElement>(`<div></div>`);
    const shadow = host.attachShadow({ mode: "open" });
    shadow.adoptedStyleSheets = [lustrousTextShimmer.styleSheet!];
    shadow.innerHTML = `<span id="a" class="lustrous-text-shimmer">Loading</span><span id="b" dir="rtl" class="lustrous-text-shimmer">טוען</span>`;
    const a = shadow.querySelector<HTMLElement>("#a")!;
    const b = shadow.querySelector<HTMLElement>("#b")!;
    if (!reduced) {
      expect(css(a, "animation-name")).toBe("lustrous-text-shimmer-sweep");
      expect(css(a, "background-image")).toContain("linear-gradient");
      expect(css(a, "background-clip")).toBe("text");
      expect(css(b, "animation-name")).toBe("lustrous-text-shimmer-sweep-rtl");
    }
    const cssText = [...lustrousTextShimmer.styleSheet!.cssRules]
      .map((r) => r.cssText)
      .join("\n")
      .toLowerCase();
    expect(cssText).toContain("prefers-reduced-motion: reduce");
    expect(cssText).toContain("forced-colors: active");
    expect(cssText).toContain("background-image: none");
    expect(cssText).toContain("background-clip: border-box");
  });

  it("persists --lustrous-type-scale-display-large-size override at mobile viewport (<= 768px)", async () => {
    await setViewport(1200, 800);
    try {
      const wrap = await fixture<HTMLDivElement>(`
        <div>
          <lustrous-text id="default" variant="display-large">Default</lustrous-text>
          <div style="--lustrous-type-scale-display-large-size: 50px; --lustrous-type-scale-display-large-line-height: 58px;">
            <lustrous-text id="custom" variant="display-large">Custom</lustrous-text>
          </div>
        </div>
      `);
      const def = wrap.querySelector<LustrousText>("#default")!;
      const custom = wrap.querySelector<LustrousText>("#custom")!;
      await Promise.all([def.updateComplete, custom.updateComplete]);

      expect(css(def, "font-size")).toBe("44px");
      expect(css(custom, "font-size")).toBe("50px");
      expect(css(custom, "line-height")).toBe("58px");

      await setViewport(500, 800);
      await expect.poll(() => css(def, "font-size")).toBe("36px");
      expect(css(custom, "font-size")).toBe("50px");
      expect(css(custom, "line-height")).toBe("58px");
    } finally {
      await setViewport(1200, 800);
    }
  });
});
