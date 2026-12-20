import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import { lightColors } from "../../theme/tokens.js";
import type { LustrousBox } from "./lustrous-box.js";
import "./lustrous-box.js";

describe("lustrous-box", () => {
  it("applies spacing, dimensions, radius, and responsive mobile-padding", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousBox>(
      `<lustrous-box padding="xl" mobile-padding="s" width="240" border-radius="l">Body</lustrous-box>`,
    );
    expect(css(el, "padding-top")).toBe("20px");
    expect(css(el, "width")).toBe("240px");
    expect(css(el, "border-top-left-radius")).toBe("14px");

    await setViewport(500, 800);
    await expect.poll(() => css(el, "padding-top")).toBe("8px");
    await setViewport(1200, 800);
  });

  it("plays fade-out when animate='fade' receives data-ending-style and disables under reduced motion", async () => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fade = await fixture<LustrousBox>(`<lustrous-box animate="fade" data-ending-style></lustrous-box>`);
    expect(css(fade, "animation-name")).toBe(reduced ? "none" : "lustrous-anim-fade-out");
    if (!reduced) {
      expect(css(fade, "animation-duration")).toBe("0.1s");
      expect(css(fade, "animation-timing-function")).toBe("cubic-bezier(0, 0, 1, 1)");
    }
    const reducedRules = fade.shadowRoot!.adoptedStyleSheets
      .flatMap((sheet) => [...sheet.cssRules])
      .filter(
        (r): r is CSSMediaRule =>
          r instanceof CSSMediaRule &&
          (r.conditionText ?? r.media.mediaText).toLowerCase().includes("prefers-reduced-motion: reduce"),
      )
      .flatMap((m) => [...m.cssRules])
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
    const fadeExitRule = reducedRules.find((r) =>
      r.selectorText
        .toLowerCase()
        .split(",")
        .map((s) => s.replace(/\s+/g, "").replace(/'/g, '"'))
        .includes(':host([animate="fade"][data-ending-style])'),
    );
    expect(fadeExitRule).toBeTruthy();
    expect(fadeExitRule!.style.animationName.toLowerCase()).toBe("none");
  });

  it("supports focus-ring ('outset', 'inset', boolean, 'false') backed by --lustrous-focus-ring-* tokens", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <button id="before" type="button">Before</button>
        <lustrous-box id="bool" tabindex="0" focus-ring>Bool</lustrous-box>
        <lustrous-box id="outset" tabindex="0" focus-ring="outset">Outset</lustrous-box>
        <lustrous-box id="inset" tabindex="0" focus-ring="inset">Inset</lustrous-box>
        <lustrous-box id="off" tabindex="0" focus-ring="false">Off</lustrous-box>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const boolBox = wrap.querySelector<LustrousBox>("#bool")!;
    const outset = wrap.querySelector<LustrousBox>("#outset")!;
    const inset = wrap.querySelector<LustrousBox>("#inset")!;
    const off = wrap.querySelector<LustrousBox>("#off")!;
    await Promise.all([boolBox.updateComplete, outset.updateComplete, inset.updateComplete, off.updateComplete]);

    expect(boolBox.focusRing).toBe(true);
    expect(outset.focusRing).toBe("outset");
    expect(inset.focusRing).toBe("inset");
    expect(off.focusRing).toBe(false);

    before.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(boolBox);
    expect(css(boolBox, "outline-style")).toBe("solid");
    expect(css(boolBox, "--lustrous-focus-ring-width")).toBe("2.5px");
    expect(parseFloat(css(boolBox, "outline-width"))).toBeGreaterThanOrEqual(2);
    expect(css(boolBox, "outline-offset")).toBe("2px");

    boolBox.style.setProperty("--lustrous-focus-ring-width", "4px");
    boolBox.style.setProperty("--lustrous-focus-ring-offset", "4px");
    expect(css(boolBox, "outline-width")).toBe("4px");
    expect(css(boolBox, "outline-offset")).toBe("4px");

    await userEvent.tab();
    expect(document.activeElement).toBe(outset);
    expect(css(outset, "outline-style")).toBe("solid");
    expect(parseFloat(css(outset, "outline-width"))).toBeGreaterThanOrEqual(2);
    expect(css(outset, "outline-offset")).toBe("2px");

    await userEvent.tab();
    expect(document.activeElement).toBe(inset);
    expect(css(inset, "outline-style")).toBe("solid");
    expect(parseFloat(css(inset, "outline-width"))).toBeGreaterThanOrEqual(2);
    expect(css(inset, "--lustrous-focus-ring-inset-offset")).toBe("-2.5px");
    expect(parseFloat(css(inset, "outline-offset"))).toBeLessThanOrEqual(-2);

    inset.style.setProperty("--lustrous-focus-ring-inset-offset", "-4px");
    expect(css(inset, "outline-offset")).toBe("-4px");

    await userEvent.tab();
    expect(document.activeElement).toBe(off);
    expect(css(off, "outline-style")).toBe("none");

    // Reflecting property back to attributes.
    off.focusRing = "inset";
    await off.updateComplete;
    expect(off.getAttribute("focus-ring")).toBe("inset");
    off.focusRing = false;
    await off.updateComplete;
    expect(off.getAttribute("focus-ring")).toBe("false");
    off.focusRing = undefined;
    await off.updateComplete;
    expect(off.hasAttribute("focus-ring")).toBe(false);

    // Forced-colors uses Highlight for active focus-ring rules.
    const forcedRules = boolBox.shadowRoot!.adoptedStyleSheets
      .flatMap((sheet) => [...sheet.cssRules])
      .filter(
        (r): r is CSSMediaRule =>
          r instanceof CSSMediaRule &&
          (r.conditionText ?? r.media.mediaText).toLowerCase().includes("forced-colors: active"),
      )
      .flatMap((m) => [...m.cssRules])
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
    const forcedFocusRing = forcedRules.find((r) => r.selectorText.includes("focus-ring"));
    expect(forcedFocusRing).toBeTruthy();
    expect(forcedFocusRing!.style.outlineColor.toLowerCase()).toBe("highlight");
  });

  it("supports background='user-bubble' and flips --lustrous-surface-control across nested surfaces", async () => {
    const root = await fixture<LustrousBox>(`
      <lustrous-box id="outer" background="surface">
        <lustrous-box id="dim" background="surface-dim">
          <lustrous-box id="nested-bright" background="surface-bright"></lustrous-box>
        </lustrous-box>
        <lustrous-box id="bubble" background="user-bubble">
          <lustrous-box id="nested-low" background="surface-container-low"></lustrous-box>
        </lustrous-box>
        <lustrous-box id="high" background="surface-container-high"></lustrous-box>
        <lustrous-box id="highest" background="surface-container-highest"></lustrous-box>
        <lustrous-box id="container" background="surface-container"></lustrous-box>
        <lustrous-box id="accent" background="surface-accent"></lustrous-box>
      </lustrous-box>
    `);
    const q = (id: string) => root.querySelector<LustrousBox>(`#${id}`)!;
    await Promise.all([
      root.updateComplete,
      q("dim").updateComplete,
      q("nested-bright").updateComplete,
      q("bubble").updateComplete,
      q("nested-low").updateComplete,
      q("high").updateComplete,
      q("highest").updateComplete,
      q("container").updateComplete,
      q("accent").updateComplete,
    ]);

    expect(css(root, "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);
    expect(css(q("dim"), "--lustrous-surface-control")).toBe(lightColors["surface-bright"]);
    expect(css(q("nested-bright"), "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);

    expect(css(q("bubble"), "background-color")).toBe("rgb(219, 234, 254)");
    expect(css(q("bubble"), "--lustrous-surface-control")).toBe(lightColors["surface-bright"]);
    expect(css(q("bubble"), "--lustrous-text-muted")).toContain("color-mix");
    expect(css(q("nested-low"), "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);

    for (const id of ["high", "highest", "container", "accent"]) {
      expect(css(q(id), "--lustrous-surface-control"), id).toBe(lightColors["surface-bright"]);
    }
  });

  it("draws high-contrast focus rings on surface-inverted and code backgrounds via --lustrous-focus-ring-color", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 24px">
        <button id="before" type="button">Before</button>
        <lustrous-box id="inverted" background="surface-inverted" tabindex="0" focus-ring>Inverted</lustrous-box>
        <lustrous-box id="code" background="code" tabindex="0" focus-ring>Code</lustrous-box>
        <div id="on-surface-probe" style="color: var(--lustrous-color-on-surface)"></div>
        <div id="code-text-probe" style="color: var(--lustrous-color-code-primary-text)"></div>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const inverted = wrap.querySelector<LustrousBox>("#inverted")!;
    const code = wrap.querySelector<LustrousBox>("#code")!;
    const onSurfaceColor = css(wrap.querySelector("#on-surface-probe")!, "color");
    const codeTextColor = css(wrap.querySelector("#code-text-probe")!, "color");

    before.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(inverted);
    expect(css(inverted, "outline-style")).toBe("solid");
    expect(css(inverted, "outline-color")).toBe(onSurfaceColor);
    expect(css(inverted, "outline-color")).not.toBe(css(inverted, "color"));

    await userEvent.tab();
    expect(document.activeElement).toBe(code);
    expect(css(code, "outline-style")).toBe("solid");
    expect(css(code, "outline-color")).toBe(codeTextColor);
  });
});
