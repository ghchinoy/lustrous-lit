import { afterEach, describe, expect, it } from "vitest";
import "../components/lustrous-box/lustrous-box.js";
import { css, fixture, setViewport } from "../test/fixture.js";
import {
  breakpoints,
  darkColors,
  DEFAULT_LUSTROUS_LABELS,
  focusRing,
  getLustrousLabels,
  installLustrousTheme,
  lightColors,
  lustrousFocusRing,
  lustrousIconStyles,
  lustrousStateLayer,
  lustrousThemeCssText,
  menuCompactItem,
  readLustrousThemePreference,
  resolveLustrousTheme,
  setLustrousLabels,
  setLustrousTheme,
  type LustrousColorToken,
} from "./index.js";

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = hexLuminance(fg);
  const l2 = hexLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Lustrous theme & tokens", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    setLustrousLabels();
  });

  it("installs @layer lustrous tokens on document and switches light/dark via data-theme", async () => {
    installLustrousTheme();
    const el = await fixture<HTMLDivElement>(`<div>hello</div>`);
    setLustrousTheme("light");
    expect(css(el, "--lustrous-color-surface")).toBe("#ffffff");
    expect(css(el, "--lustrous-color-accent")).toBe("#1d4ed8");

    setLustrousTheme("dark");
    expect(css(el, "--lustrous-color-surface")).toBe("#111827");
    expect(css(el, "--lustrous-color-accent")).toBe("#60a5fa");
  });

  it("supports nested light-DOM theme islands and resolveLustrousTheme()", async () => {
    installLustrousTheme();
    setLustrousTheme("light");
    const island = await fixture<HTMLDivElement>(`<div data-theme="dark"><span id="child">inside</span></div>`);
    const child = island.querySelector("#child")!;
    expect(resolveLustrousTheme(child)).toBe("dark");
    expect(css(child, "--lustrous-color-surface")).toBe("#111827");
  });

  it("persists and reads theme preferences in localStorage", () => {
    const key = "lustrous-test-theme";
    localStorage.removeItem(key);
    expect(readLustrousThemePreference(key, "system")).toBe("system");
    setLustrousTheme("dark", { storageKey: key });
    expect(readLustrousThemePreference(key)).toBe("dark");
    localStorage.removeItem(key);
  });

  it("steps down display and headline typography classes at <=768px", async () => {
    installLustrousTheme();
    await setViewport(1200, 800);
    const el = await fixture<HTMLHeadingElement>(`<h1 class="lustrous-display-large">Title</h1>`);
    expect(css(el, "font-size")).toBe("44px");
    await setViewport(500, 800);
    await expect.poll(() => css(el, "font-size")).toBe("36px");
    await setViewport(1200, 800);
  });

  it("enforces WCAG AA >= 4.5:1 text contrast and >= 3:1 outline contrast across both themes", () => {
    const textPairs: Array<[LustrousColorToken, LustrousColorToken]> = [
      ["on-background", "background"],
      ["on-surface", "surface"],
      ["on-surface", "surface-container"],
      ["on-surface-variant", "surface"],
      ["on-surface-variant", "surface-container"],
      ["on-surface-variant", "surface-container-high"],
      ["on-surface-variant", "surface-container-highest"],
      ["primary", "surface"],
      ["on-primary", "primary"],
      ["on-primary-container", "primary-container"],
      ["on-accent", "accent"],
      ["on-accent-container", "accent-container"],
      ["tertiary", "surface"],
      ["on-tertiary-container", "tertiary-container"],
      ["positive", "surface"],
      ["on-positive-container", "positive-container"],
      ["warning", "surface"],
      ["on-warning-container", "warning-container"],
      ["error", "surface"],
      ["on-error-container", "error-container"],
      ["on-category-cobalt", "category-cobalt"],
      ["on-category-emerald", "category-emerald"],
      ["on-category-amber", "category-amber"],
      ["on-category-rose", "category-rose"],
      ["on-category-violet", "category-violet"],
      ["on-category-teal", "category-teal"],
    ];

    for (const [fgKey, bgKey] of textPairs) {
      const lFg = lightColors[fgKey];
      const lBg = lightColors[bgKey];
      expect(contrastRatio(lFg, lBg), `light ${fgKey} on ${bgKey}`).toBeGreaterThanOrEqual(4.5);

      const dFg = darkColors[fgKey] ?? lightColors[fgKey];
      const dBg = darkColors[bgKey] ?? lightColors[bgKey];
      expect(contrastRatio(dFg, dBg), `dark ${fgKey} on ${bgKey}`).toBeGreaterThanOrEqual(4.5);
    }

    // WCAG 1.4.11 non-text 3:1 contrast for control outlines
    expect(contrastRatio(lightColors.outline, lightColors.surface)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(darkColors.outline!, darkColors.surface!)).toBeGreaterThanOrEqual(3);

    // Adjacent neutral surface tiers & hairline borders stay distinct in both themes
    expect(lightColors["surface-container-low"]).not.toBe(lightColors.background);
    expect(lightColors["surface-container-low"]).not.toBe(lightColors.surface);
    expect(lightColors["surface-container-highest"]).not.toBe(lightColors["outline-variant"]);
    expect(darkColors["surface-container-low"]).not.toBe(darkColors.background);
    expect(darkColors["surface-container-highest"]).not.toBe(darkColors["outline-variant"]);
  });

  it("merges and resets localized default labels via setLustrousLabels()", () => {
    expect(getLustrousLabels()).toEqual(DEFAULT_LUSTROUS_LABELS);
    setLustrousLabels({ close: "Fermer" });
    expect(getLustrousLabels().close).toBe("Fermer");
    expect(getLustrousLabels().dismiss).toBe("Dismiss");
    setLustrousLabels();
    expect(getLustrousLabels()).toEqual(DEFAULT_LUSTROUS_LABELS);
  });

  it("emits focusRing, menuCompactItem, aboveMobile, and component layout tokens in lustrousThemeCssText", () => {
    expect(breakpoints.aboveMobile).toBe("(width > 768px)");
    expect(focusRing).toEqual({ width: "2.5px", offset: "2px", "inset-offset": "-2.5px" });
    expect(menuCompactItem).toEqual({
      labelSize: "13px",
      labelLineHeight: "17px",
      paddingInline: "8px",
      contentGap: "8px",
      badgePaddingInline: "8px",
    });

    for (const [k, v] of Object.entries(focusRing)) {
      expect(lustrousThemeCssText).toContain(`--lustrous-focus-ring-${k}: ${v};`);
    }
    expect(lustrousThemeCssText).toContain("--lustrous-link-underline-color: currentColor;");
    expect(lustrousThemeCssText).toContain("--lustrous-link-underline-thickness: 0.08em;");
    expect(lustrousThemeCssText).toContain("--lustrous-snackbar-top-offset: 0px;");
    expect(lustrousThemeCssText).toContain("--lustrous-snackbar-bottom-offset: 0px;");
    expect(lustrousThemeCssText).toContain("--lustrous-tooltip-max-width: 200px;");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-label-size: 13px;");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-label-line-height: 17px;");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-padding-inline: 8px;");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-content-gap: 8px;");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-badge-padding-inline: 8px;");

    expect(lustrousFocusRing.cssText).toContain("var(--lustrous-focus-ring-width)");
    expect(lustrousFocusRing.cssText).toContain("var(--lustrous-focus-ring-offset)");
    expect(lustrousFocusRing.cssText).not.toMatch(/var\(--lustrous-[^,)]*,/);

    expect(lustrousIconStyles.cssText).toContain("svg.lustrous-icon-inline-end");
    expect(lustrousIconStyles.cssText).toContain("svg.lustrous-icon-inline-end:dir(rtl)");
    expect(lustrousStateLayer.cssText).toContain('.state-layer[aria-disabled="true"]:not(:disabled):focus-visible::after');
  });

  it("re-resolves derived tokens on nested [data-lustrous-theme='dark'] islands inside light <lustrous-box background='surface'>", async () => {
    installLustrousTheme();
    setLustrousTheme("light");
    const outer = await fixture<HTMLElement>(`
      <lustrous-box background="surface">
        <div id="nested-dark" data-lustrous-theme="dark">
          <div id="nested-light" data-lustrous-theme="light"></div>
        </div>
        <lustrous-box id="self-dark" background="surface" data-lustrous-theme="dark"></lustrous-box>
      </lustrous-box>
    `);
    const nestedDark = outer.querySelector<HTMLElement>("#nested-dark")!;
    const nestedLight = outer.querySelector<HTMLElement>("#nested-light")!;
    const selfDark = outer.querySelector<HTMLElement>("#self-dark")!;

    expect(css(outer, "--lustrous-text-muted")).toBe(lightColors["on-surface-variant"]);
    expect(css(outer, "--lustrous-color-surface")).toBe(lightColors.surface);

    expect(css(nestedDark, "--lustrous-text-muted")).toBe(darkColors["on-surface-variant"]);
    expect(css(nestedDark, "--lustrous-color-surface")).toBe(darkColors.surface);
    expect(css(nestedDark, "--lustrous-elevation-level1")).toContain(darkColors.elevation1!);

    expect(css(selfDark, "--lustrous-text-muted")).toBe(darkColors["on-surface-variant"]);
    expect(css(selfDark, "--lustrous-color-surface")).toBe(darkColors.surface);

    expect(css(nestedLight, "--lustrous-text-muted")).toBe(lightColors["on-surface-variant"]);
    expect(css(nestedLight, "--lustrous-color-surface")).toBe(lightColors.surface);
  });
});
