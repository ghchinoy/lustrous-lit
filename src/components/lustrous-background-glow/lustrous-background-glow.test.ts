import { describe, expect, it } from "vitest";
import { css, fixture, setViewport } from "../../test/fixture.js";
import "./lustrous-background-glow.js";
import type { LustrousBackgroundGlow } from "./lustrous-background-glow.js";

describe("lustrous-background-glow", () => {
  it("radial: decorative blurred capsule on desktop, bottom wash on mobile", async () => {
    await setViewport(1200, 800);
    const wrap = await fixture<HTMLElement>(
      `<div style="position: relative; height: 600px"><lustrous-background-glow></lustrous-background-glow></div>`,
    );
    const el = wrap.querySelector<LustrousBackgroundGlow>("lustrous-background-glow")!;
    await el.updateComplete;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(css(el, "position")).toBe("absolute");
    expect(css(el, "pointer-events")).toBe("none");
    expect(css(el, "filter")).toBe("blur(125px)");
    expect(css(el, "height")).toBe("300px");
    expect(css(el, "background-image")).toContain("radial-gradient");
    expect(css(el, "animation-name")).toBe("lustrous-glow-radial");

    await setViewport(400, 800);
    expect(css(el, "filter")).toBe("none");
    expect(css(el, "bottom")).toBe("0px");
    expect(css(el, "background-image")).toContain("radial-gradient");
    expect(css(el, "animation-name")).toBe("lustrous-glow-fade");
  });

  it("linear fills the container and supports accent, neutral, and tertiary tints; animated=false disables entrance", async () => {
    await setViewport(1200, 800);
    const wrap = await fixture<HTMLElement>(
      `<div style="position: relative; height: 200px; width: 300px"><lustrous-background-glow variant="linear" animated="false"></lustrous-background-glow></div>`,
    );
    const el = wrap.querySelector<LustrousBackgroundGlow>("lustrous-background-glow")!;
    await el.updateComplete;
    expect(el.animated).toBe(false);
    expect(css(el, "height")).toBe("200px");
    expect(css(el, "animation-name")).toBe("none");
    expect(css(el, "background-image")).toContain("linear-gradient(45deg");
    expect(css(el, "background-image")).toContain("rgb(219, 234, 254)");

    el.tint = "neutral";
    await el.updateComplete;
    expect(css(el, "background-image")).toContain("rgb(203, 213, 225)");

    el.tint = "tertiary";
    await el.updateComplete;
    expect(css(el, "background-image")).toBe("none");
    const afterBg = getComputedStyle(el, "::after").backgroundImage;
    expect(afterBg).toContain("rgb(204, 251, 241)");
    expect(afterBg).toContain("rgb(15, 118, 110)");

    el.variant = "radial";
    await el.updateComplete;
    const radialAfterBg = getComputedStyle(el, "::after").backgroundImage;
    expect(radialAfterBg).toContain("radial-gradient");
    expect(radialAfterBg).toContain("rgb(204, 251, 241)");
    expect(radialAfterBg).toContain("rgb(15, 118, 110)");

    el.animated = true;
    await el.updateComplete;
    expect(el.hasAttribute("animated")).toBe(false);
    expect(css(el, "animation-name")).toBe("lustrous-glow-radial");

    el.animated = false;
    await el.updateComplete;
    expect(el.getAttribute("animated")).toBe("false");
    expect(css(el, "animation-name")).toBe("none");
  });

  it("masked renders two-frame SVG mask body and 50% bloom layers across tints and dark theme", async () => {
    await setViewport(1200, 800);
    const wrap = await fixture<HTMLElement>(
      `<div style="position: relative; height: 400px; width: 600px"><lustrous-background-glow variant="masked" animated="false"></lustrous-background-glow></div>`,
    );
    const el = wrap.querySelector<LustrousBackgroundGlow>("lustrous-background-glow")!;
    await el.updateComplete;
    const body = el.shadowRoot!.querySelector<HTMLElement>("[data-masked-glow-layer=body]")!;
    const tertiary = el.shadowRoot!.querySelector<HTMLElement>("[data-masked-glow-layer=tertiary]")!;
    const bloom = el.shadowRoot!.querySelector<HTMLElement>("[data-masked-glow-layer=bloom]")!;
    expect(css(body, "background-color")).toBe("rgb(219, 234, 254)");
    expect(css(bloom, "opacity")).toBe("0.5");
    expect(css(tertiary, "opacity")).toBe("0");

    el.tint = "tertiary";
    await el.updateComplete;
    void css(tertiary, "opacity");
    el.shadowRoot!.getAnimations().forEach((a) => a.finish());
    expect(css(tertiary, "opacity")).toBe("1");
    expect(css(tertiary, "background-image")).toContain("rgb(204, 251, 241)");
    expect(css(tertiary, "background-image")).toContain("rgb(15, 118, 110)");

    wrap.setAttribute("data-theme", "dark");
    await el.updateComplete;
    expect(css(tertiary, "background-image")).toContain("rgb(17, 94, 89)");
    expect(css(tertiary, "background-image")).toContain("rgb(94, 234, 212)");

    wrap.removeAttribute("data-theme");
    el.tint = "neutral";
    await el.updateComplete;
    void css(body, "background-color");
    el.shadowRoot!.getAnimations().forEach((a) => a.finish());
    expect(css(body, "background-color")).toBe("rgb(203, 213, 225)");
  });
});
