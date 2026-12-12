import { describe, expect, it } from "vitest";
import { css, fixture, setViewport } from "../../test/fixture.js";
import { lustrousTextShimmer, type LustrousText } from "./lustrous-text.js";
import "./lustrous-text.js";

describe("lustrous-text", () => {
  it("applies typography variants and exposes ARIA heading via ElementInternals", async () => {
    const el = await fixture<LustrousText>(`<lustrous-text variant="headline-medium" heading="2">Section</lustrous-text>`);
    expect(css(el, "display")).toBe("block");
    expect(el.internals?.role).toBe("heading");
    expect(el.internals?.ariaLevel).toBe("2");
  });

  it("applies RTL-aware mask-image shimmer and disables it under reduced-motion and forced-colors", async () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wrap = await fixture<HTMLElement>(
      `<div><lustrous-text id="ltr" shimmer>Thinking…</lustrous-text><lustrous-text id="rtl" dir="rtl" shimmer>חושב…</lustrous-text></div>`,
    );
    const ltr = wrap.querySelector<LustrousText>("#ltr")!;
    const rtl = wrap.querySelector<LustrousText>("#rtl")!;
    await Promise.all([ltr.updateComplete, rtl.updateComplete]);

    expect(ltr.shimmer).toBe(true);
    expect(ltr.hasAttribute("shimmer")).toBe(true);
    if (!reduced) {
      expect(css(ltr, "animation-name")).toBe("lustrous-text-shimmer-sweep");
      expect(css(ltr, "animation-duration")).toBe("2s");
      expect(css(ltr, "animation-delay")).toBe("-0.4s");
      expect(css(ltr, "animation-iteration-count")).toBe("infinite");
      expect(css(ltr, "mask-image")).toContain("linear-gradient");
      expect(css(ltr, "mask-size")).toBe("260% 100%");
      expect(css(ltr, "mask-repeat")).toBe("no-repeat");
      expect(css(rtl, "animation-name")).toBe("lustrous-text-shimmer-sweep-rtl");
    } else {
      expect(css(ltr, "animation-name")).toBe("none");
      expect(css(ltr, "mask-image")).toBe("none");
    }

    // Verify both reduced-motion and forced-colors media blocks explicitly disable animation and mask-image.
    for (const query of ["prefers-reduced-motion: reduce", "forced-colors: active"]) {
      const mediaRules = ltr.shadowRoot!.adoptedStyleSheets
        .flatMap((sheet) => [...sheet.cssRules])
        .filter(
          (r): r is CSSMediaRule =>
            r instanceof CSSMediaRule && (r.conditionText ?? r.media.mediaText).toLowerCase().includes(query),
        )
        .flatMap((m) => [...m.cssRules])
        .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
      const shimmerGuard = mediaRules.find((r) => r.selectorText.includes(":host([shimmer])"));
      expect(shimmerGuard, query).toBeTruthy();
      expect(shimmerGuard!.style.animationName.toLowerCase(), query).toBe("none");
      expect(shimmerGuard!.style.maskImage.toLowerCase(), query).toBe("none");
    }

    // Turning off shimmer removes the attribute and resets mask/animation.
    ltr.shimmer = false;
    await ltr.updateComplete;
    expect(ltr.hasAttribute("shimmer")).toBe(false);
    expect(css(ltr, "animation-name")).toBe("none");
    expect(css(ltr, "mask-image")).toBe("none");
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
      expect(css(a, "mask-image")).toContain("linear-gradient");
      expect(css(b, "animation-name")).toBe("lustrous-text-shimmer-sweep-rtl");
    }
    const cssText = [...lustrousTextShimmer.styleSheet!.cssRules]
      .map((r) => r.cssText)
      .join("\n")
      .toLowerCase();
    expect(cssText).toContain("prefers-reduced-motion: reduce");
    expect(cssText).toContain("forced-colors: active");
    expect(cssText).toContain("mask-image: none");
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
