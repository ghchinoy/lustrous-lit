import { afterEach, describe, expect, it } from "vitest";
import "../components/lustrous-box/lustrous-box.js";
import { lightboxDarkDeclarations } from "../components/lustrous-lightbox/lightbox-base.js";
import { css, fixture, setViewport } from "../test/fixture.js";
import {
  breakpoints,
  buttonSize,
  darkColors,
  DEFAULT_LUSTROUS_LABELS,
  focusRing,
  getLustrousLabels,
  iconButtonSize,
  iconScale,
  installLustrousTheme,
  lightColors,
  lustrousFocusRing,
  lustrousIconStyles,
  lustrousStateLayer,
  lustrousThemeCssText,
  menuCompactItem,
  mobileTypeScale,
  platterMaterialDark,
  platterMaterialLight,
  platterMaterialLightColors,
  platterMaterialLightShadows,
  readLustrousThemePreference,
  resolveLustrousTheme,
  setLustrousLabels,
  setLustrousTheme,
  typeScale,
  typographyDeclarations,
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
    expect(css(el, "--lustrous-color-user-bubble")).toBe("#dbeafe");

    setLustrousTheme("dark");
    expect(css(el, "--lustrous-color-surface")).toBe("#111827");
    expect(css(el, "--lustrous-color-accent")).toBe("#73b3fd");
    expect(css(el, "--lustrous-color-user-bubble")).toBe("#1e3a8a");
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
      ["on-surface-variant", "user-bubble"],
      ["primary", "surface"],
      ["primary", "surface-container-high"],
      ["primary", "surface-container-highest"],
      ["primary", "user-bubble"],
      ["accent", "surface"],
      ["accent", "surface-container-high"],
      ["accent", "surface-container-highest"],
      ["accent", "user-bubble"],
      ["on-primary", "primary"],
      ["on-primary-container", "primary-container"],
      ["on-accent", "accent"],
      ["on-accent-container", "accent-container"],
      ["on-surface", "user-bubble"],
      ["tertiary", "surface"],
      ["tertiary", "surface-container-high"],
      ["tertiary", "surface-container-highest"],
      ["tertiary", "user-bubble"],
      ["on-tertiary-container", "tertiary-container"],
      ["positive", "surface"],
      ["positive", "surface-container-high"],
      ["positive", "surface-container-highest"],
      ["positive", "user-bubble"],
      ["on-positive-container", "positive-container"],
      ["warning", "surface"],
      ["warning", "surface-container-high"],
      ["warning", "surface-container-highest"],
      ["warning", "user-bubble"],
      ["on-warning-container", "warning-container"],
      ["error", "surface"],
      ["error", "surface-container-high"],
      ["error", "surface-container-highest"],
      ["error", "user-bubble"],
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

    // WCAG 1.4.3 >= 4.5:1 text contrast across every interpolated sRGB stop of lustrous-text shimmer
    const mixHex = (a: string, b: string, t: number): string => {
      const parse = (h: string) => {
        const c = h.replace("#", "");
        return [
          Number.parseInt(c.slice(0, 2), 16),
          Number.parseInt(c.slice(2, 4), 16),
          Number.parseInt(c.slice(4, 6), 16),
        ];
      };
      const [ar, ag, ab] = parse(a);
      const [br, bg, bb] = parse(b);
      const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
      return `#${hex(ar + (br - ar) * t)}${hex(ag + (bg - ag) * t)}${hex(ab + (bb - ab) * t)}`;
    };

    const shimmerForegrounds: Array<[LustrousColorToken, LustrousColorToken]> = [
      ["on-surface", "on-surface-variant"],
      ["on-surface-variant", "on-surface"],
      ["primary", "on-surface"],
      ["accent", "on-surface"],
      ["tertiary", "on-surface"],
      ["positive", "on-surface"],
      ["warning", "on-surface"],
      ["error", "on-surface"],
    ];
    const shimmerSurfaces: LustrousColorToken[] = [
      "background",
      "surface",
      "surface-dim",
      "surface-bright",
      "surface-background",
      "surface-container-low",
      "surface-container",
      "surface-container-high",
      "surface-container-highest",
      "user-bubble",
    ];

    for (const [fgKey, peakKey] of shimmerForegrounds) {
      for (const bgKey of shimmerSurfaces) {
        for (let step = 0; step <= 20; step++) {
          const t = step / 20;
          const lColor = mixHex(lightColors[fgKey], lightColors[peakKey], t);
          expect(contrastRatio(lColor, lightColors[bgKey]), `light shimmer ${fgKey}->${peakKey} t=${t} on ${bgKey}`).toBeGreaterThanOrEqual(4.5);

          const dFg = darkColors[fgKey] ?? lightColors[fgKey];
          const dPeak = darkColors[peakKey] ?? lightColors[peakKey];
          const dBg = darkColors[bgKey] ?? lightColors[bgKey];
          const dColor = mixHex(dFg, dPeak, t);
          expect(contrastRatio(dColor, dBg), `dark shimmer ${fgKey}->${peakKey} t=${t} on ${bgKey}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }

    // WCAG 1.4.11 >= 3:1 non-text contrast for --lustrous-color-selection-border (primary) against neutral & active surfaces
    for (const bgKey of ["surface", "surface-dim", "surface-container", "surface-container-high", "surface-container-highest"] as LustrousColorToken[]) {
      expect(contrastRatio(lightColors.primary, lightColors[bgKey]), `light selection border on ${bgKey}`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(darkColors.primary!, darkColors[bgKey] ?? lightColors[bgKey]), `dark selection border on ${bgKey}`).toBeGreaterThanOrEqual(3);
    }

    // Adjacent neutral surface tiers & hairline borders stay distinct in both themes
    expect(lightColors["surface-container-low"]).not.toBe(lightColors.background);
    expect(lightColors["surface-container-low"]).not.toBe(lightColors.surface);
    expect(lightColors["surface-container-highest"]).not.toBe(lightColors["outline-variant"]);
    expect(darkColors["surface-container-low"]).not.toBe(darkColors.background);
    expect(darkColors["surface-container-highest"]).not.toBe(darkColors["outline-variant"]);
  });

  it("merges and resets localized default labels via setLustrousLabels()", () => {
    expect(getLustrousLabels()).toEqual(DEFAULT_LUSTROUS_LABELS);
    expect(DEFAULT_LUSTROUS_LABELS.expandSheet).toBe("Expand sheet");
    expect(DEFAULT_LUSTROUS_LABELS.collapseSheet).toBe("Collapse sheet");
    setLustrousLabels({ close: "Fermer", expandSheet: "Développer la feuille" });
    expect(getLustrousLabels().close).toBe("Fermer");
    expect(getLustrousLabels().expandSheet).toBe("Développer la feuille");
    expect(getLustrousLabels().collapseSheet).toBe("Collapse sheet");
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
      expect(lustrousThemeCssText).toContain(`--lustrous-focus-ring-${k}:${v}`);
    }
    expect(lustrousThemeCssText).toContain("--lustrous-link-underline-color:currentColor");
    expect(lustrousThemeCssText).toContain("--lustrous-link-underline-thickness:0.08em");
    expect(lustrousThemeCssText).toContain("--lustrous-snackbar-top-offset:0px");
    expect(lustrousThemeCssText).toContain("--lustrous-snackbar-bottom-offset:0px");
    expect(lustrousThemeCssText).toContain("--lustrous-tooltip-max-width:200px");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-label-size:13px");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-label-line-height:17px");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-padding-inline:8px");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-content-gap:8px");
    expect(lustrousThemeCssText).toContain("--lustrous-menu-compact-badge-padding-inline:8px");

    expect(lustrousFocusRing.cssText).toContain("var(--lustrous-focus-ring-width)");
    expect(lustrousFocusRing.cssText).toContain("var(--lustrous-focus-ring-color)");
    expect(lustrousFocusRing.cssText).toContain("var(--lustrous-focus-ring-offset)");
    expect(lustrousFocusRing.cssText).not.toMatch(/var\(--lustrous-[^,)]*,/);
    expect(lustrousThemeCssText).toContain("--lustrous-focus-ring-color:var(--lustrous-color-on-surface)");

    // Theme CSS is minified and merges :root with light selectors so light tokens are emitted only once.
    expect(lustrousThemeCssText).not.toContain("\n");
    const lightBgMatches = lustrousThemeCssText.match(
      new RegExp(`--lustrous-color-background:${lightColors.background}`, "g"),
    );
    expect(lightBgMatches).toHaveLength(1);

    // lightboxDarkDeclarations includes full dark & platter tokens so arbitrary slotted controls stay legible on light pages.
    expect(lightboxDarkDeclarations.cssText).toContain("--lustrous-platter-background:");
    for (const key of [
      "on-surface",
      "on-surface-variant",
      "surface",
      "surface-bright",
      "surface-container",
      "surface-container-low",
      "surface-container-high",
      "outline-variant",
      "category-cobalt",
      "scrim",
      "scrim-immersive",
      "elevation1",
      "elevation2",
    ]) {
      expect(lightboxDarkDeclarations.cssText).toContain(`--lustrous-color-${key}:`);
    }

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
    expect(css(outer, "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);
    expect(css(outer, "--lustrous-button-accent-background")).toBe(lightColors.accent);
    expect(css(outer, "--lustrous-button-accent-foreground")).toBe(lightColors["on-accent"]);
    expect(css(outer, "--lustrous-button-accent-muted-foreground")).toBe(lightColors["on-accent"]);
    expect(css(outer, "--lustrous-focus-ring-color")).toBe(lightColors["on-surface"]);

    expect(css(nestedDark, "--lustrous-text-muted")).toBe(darkColors["on-surface-variant"]);
    expect(css(nestedDark, "--lustrous-color-surface")).toBe(darkColors.surface);
    expect(css(nestedDark, "--lustrous-elevation-level1")).toContain(darkColors.elevation1!);
    expect(css(nestedDark, "--lustrous-surface-control")).toBe(darkColors["surface-container-high"]);
    expect(css(nestedDark, "--lustrous-button-accent-background")).toBe(darkColors.accent);
    expect(css(nestedDark, "--lustrous-button-accent-foreground")).toBe(darkColors["on-accent"]);
    expect(css(nestedDark, "--lustrous-button-accent-muted-foreground")).toBe(darkColors["on-accent"]);
    expect(css(nestedDark, "--lustrous-focus-ring-color")).toBe(darkColors["on-surface"]);

    expect(css(selfDark, "--lustrous-text-muted")).toBe(darkColors["on-surface-variant"]);
    expect(css(selfDark, "--lustrous-color-surface")).toBe(darkColors.surface);
    expect(css(selfDark, "--lustrous-surface-control")).toBe(darkColors["surface-container-high"]);
    expect(css(selfDark, "--lustrous-button-accent-background")).toBe(darkColors.accent);
    expect(css(selfDark, "--lustrous-focus-ring-color")).toBe(darkColors["on-surface"]);

    expect(css(nestedLight, "--lustrous-text-muted")).toBe(lightColors["on-surface-variant"]);
    expect(css(nestedLight, "--lustrous-color-surface")).toBe(lightColors.surface);
    expect(css(nestedLight, "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);
    expect(css(nestedLight, "--lustrous-button-accent-background")).toBe(lightColors.accent);
    expect(css(nestedLight, "--lustrous-button-accent-foreground")).toBe(lightColors["on-accent"]);
    expect(css(nestedLight, "--lustrous-focus-ring-color")).toBe(lightColors["on-surface"]);
  });

  it("emits and scopes platterMaterialLight and platterMaterialDark tokens without color cycles", async () => {
    installLustrousTheme();
    setLustrousTheme("light");
    const root = await fixture<HTMLDivElement>(`
      <div>
        <div id="light-el"></div>
        <div id="dark-el" data-theme="dark"></div>
      </div>
    `);
    const lightEl = root.querySelector<HTMLElement>("#light-el")!;
    const darkEl = root.querySelector<HTMLElement>("#dark-el")!;

    expect(css(lightEl, "--lustrous-platter-backdrop-filter")).toBe(platterMaterialLight["backdrop-filter"]);
    expect(css(lightEl, "--lustrous-platter-background")).toBe(platterMaterialLight.background);
    expect(css(lightEl, "--lustrous-platter-background-hover")).toBe(platterMaterialLight["background-hover"]);
    expect(css(lightEl, "--lustrous-platter-border-color")).toBe(platterMaterialLight["border-color"]);
    expect(css(lightEl, "--lustrous-platter-highlight")).toBe(platterMaterialLight.highlight);
    expect(css(lightEl, "--lustrous-platter-on-surface")).toBe(platterMaterialLightColors["on-surface"]);
    expect(css(lightEl, "--lustrous-platter-surface")).toBe(platterMaterialLightColors.surface);
    expect(css(lightEl, "--lustrous-platter-elevation-level1")).toBe(platterMaterialLightShadows.elevation1);
    expect(css(lightEl, "--lustrous-platter-elevation-level2")).toBe(platterMaterialLightShadows.elevation2);
    expect(css(lightEl, "--lustrous-platter-submenu-open-bg")).toBe(platterMaterialLightColors["state-pressed"]);

    expect(css(darkEl, "--lustrous-platter-backdrop-filter")).toBe(platterMaterialDark["backdrop-filter"]);
    expect(css(darkEl, "--lustrous-platter-background")).toBe(platterMaterialDark.background);
    expect(css(darkEl, "--lustrous-platter-background-hover")).toBe(platterMaterialDark["background-hover"]);
    expect(css(darkEl, "--lustrous-platter-border-color")).toBe(platterMaterialDark["border-color"]);
    expect(css(darkEl, "--lustrous-platter-highlight")).toBe(platterMaterialDark.highlight);
    expect(css(darkEl, "--lustrous-platter-on-surface")).toBe(darkColors["on-surface"]);
    expect(css(darkEl, "--lustrous-platter-surface")).toBe(darkColors.surface);
    expect(css(darkEl, "--lustrous-platter-submenu-open-bg")).toBe(platterMaterialDark["background-hover"]);

    for (const decl of lustrousThemeCssText.split(/[;{}]/)) {
      if (decl.startsWith("--lustrous-platter-")) {
        expect(decl).not.toContain("var(--lustrous-color-");
      }
    }
  });

  it("resolves --lustrous-type-scale-* across desktop and mobile and preserves consumer overrides", async () => {
    installLustrousTheme();
    await setViewport(1200, 800);
    const root = await fixture<HTMLDivElement>(`
      <div>
        <h1 id="default-heading" class="lustrous-display-large">Default</h1>
        <div id="custom-scope" style="--lustrous-type-scale-display-large-size: 50px;">
          <h1 id="custom-heading" class="lustrous-display-large">Custom</h1>
        </div>
      </div>
    `);
    const defaultHeading = root.querySelector<HTMLElement>("#default-heading")!;
    const customHeading = root.querySelector<HTMLElement>("#custom-heading")!;

    expect(css(defaultHeading, "--lustrous-type-scale-display-large-size")).toBe(typeScale["display-large-size"]);
    expect(css(defaultHeading, "--lustrous-type-scale-body-medium-size")).toBe(typeScale["body-medium-size"]);
    expect(css(defaultHeading, "--lustrous-type-scale-overline-size")).toBe(typeScale["overline-size"]);
    expect(css(defaultHeading, "font-size")).toBe("44px");
    expect(css(defaultHeading, "line-height")).toBe("52px");
    expect(css(customHeading, "font-size")).toBe("50px");

    await setViewport(500, 800);
    await expect.poll(() => css(defaultHeading, "--lustrous-type-scale-display-large-size")).toBe(
      mobileTypeScale["display-large-size"],
    );
    expect(css(defaultHeading, "font-size")).toBe("36px");
    expect(css(defaultHeading, "line-height")).toBe("44px");
    expect(css(customHeading, "font-size")).toBe("50px");
    await setViewport(1200, 800);

    expect(typographyDeclarations("display-large")).toContain("var(--lustrous-type-scale-display-large-size)");
    expect(typographyDeclarations("display-large")).toContain("var(--lustrous-type-scale-display-large-line-height)");
    expect(typographyDeclarations("code")).toContain("font-size: 14px;");
  });

  it("emits buttonSize, iconButtonSize, and iconScale tokens and icon sizing rules", async () => {
    installLustrousTheme();
    const el = await fixture<HTMLDivElement>(`<div>tokens</div>`);

    expect(buttonSize).toEqual({ m: "44px", s: "36px", xs: "28px" });
    expect(iconButtonSize).toEqual({ m: "44px", s: "36px", xs: "28px" });
    expect(iconScale).toEqual({ xs: "16px", s: "20px", m: "24px", l: "32px", xl: "40px" });

    for (const [k, v] of Object.entries(buttonSize)) {
      expect(css(el, `--lustrous-button-size-${k}`)).toBe(v);
    }
    for (const [k, v] of Object.entries(iconButtonSize)) {
      expect(css(el, `--lustrous-icon-button-size-${k}`)).toBe(v);
    }
    for (const [k, v] of Object.entries(iconScale)) {
      expect(css(el, `--lustrous-icon-size-${k}`)).toBe(v);
      expect(lustrousIconStyles.cssText).toContain(`:where(svg.lustrous-icon-${k})`);
      expect(lustrousIconStyles.cssText).toContain(`var(--lustrous-icon-size-${k})`);
    }
  });
});
