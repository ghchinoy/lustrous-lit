import { html, render, svg } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import "../../icons/all.js";
import { css, fixture } from "../../test/fixture.js";
import {
  clearCustomLustrousIcons,
  isInlineEndIcon,
  LUSTROUS_DIRECTIONAL_ICONS,
  LUSTROUS_FILLED_ICON_NAMES,
  LUSTROUS_ICON_NAMES,
  LUSTROUS_INLINE_END_ICONS,
  LustrousIcon,
  registerLustrousIcons,
  renderIcon,
  type LustrousCoreIconName,
} from "./lustrous-icon.js";

const PORTED_CLEAN_ICONS: readonly LustrousCoreIconName[] = [
  "accountBalance", "addPhotoAlternate", "album", "altRoute", "alternateEmail", "apps",
  "autoAwesome", "autoStories", "backgroundReplace", "block", "calendarMonth", "canvas", "cast",
  "celebration", "checklist", "checkroom", "codeXml", "collapseAll", "collapseEnd", "creditCard",
  "crop169", "crop916", "cropFree", "dashboard", "designServices", "desktopWindows",
  "directionsCar", "directionsRun", "directionsTransit", "directionsWalk", "doNotDisturbOn",
  "editPrompt", "editRectangle", "editSquare", "enterprise", "enterpriseOff", "expandAll",
  "fileExport", "financeMode", "fitnessCenter", "flight", "floatLandscape2", "function",
  "genMedia", "gif2", "grocery", "healthAndSafety", "hiking", "homeStorage", "hotel",
  "imageEditAuto", "inbox", "inkEraser", "linkOff", "localCafe", "localFireDepartment",
  "localHospital", "localShipping", "map", "matchCase", "micAlert", "mobile3", "mobileChat",
  "mood", "musicAudio", "musicNote2", "noteStack", "openInBrowser", "park", "photoPrints",
  "pottedPlant", "psychology", "ramenDining", "repeat", "report", "restaurant", "scheduleAuto",
  "screenShare", "screensaverAuto", "screenshotRegion", "selectWindow2", "selfImprovement",
  "shoeCleats", "shoppingBag", "showChart", "skillet", "spa", "spoke", "sportsCricket",
  "sportsEsports", "sportsSoccer", "stickyNote", "storefront", "subtitlesOff", "teamDashboard",
  "terrain", "travelExplore", "trophy", "unfoldLess", "unfoldMore", "voiceSelection", "wbSunny",
  "webTraffic", "weekend", "widgets", "zoomIn", "zoomOut",
];

describe("lustrous-icon", () => {
  afterEach(() => {
    clearCustomLustrousIcons();
  });

  it("renders decorative by default and role=img when labelled", async () => {
    const deco = await fixture<LustrousIcon>(`<lustrous-icon name="search" size="m"></lustrous-icon>`);
    const decoSvg = deco.shadowRoot!.querySelector("svg")!;
    expect(decoSvg.getAttribute("aria-hidden")).toBe("true");
    expect(decoSvg.getAttribute("width")).toBe("24");

    const named = await fixture<LustrousIcon>(`<lustrous-icon name="info" label="Information"></lustrous-icon>`);
    const namedSvg = named.shadowRoot!.querySelector("svg")!;
    expect(namedSvg.getAttribute("role")).toBe("img");
    expect(namedSvg.getAttribute("aria-label")).toBe("Information");
  });

  it("renders every core icon with dedicated non-empty SVG children", async () => {
    expect(LUSTROUS_ICON_NAMES.length).toBe(303);
    expect(new Set(LUSTROUS_ICON_NAMES).size).toBe(303);

    const unknownHost = document.createElement("div");
    render(renderIcon("__unknown_icon__"), unknownHost);
    const fallbackMarkup = unknownHost.querySelector("svg")!.innerHTML;

    const el = await fixture<LustrousIcon>(`<lustrous-icon></lustrous-icon>`);
    for (const name of LUSTROUS_ICON_NAMES) {
      el.name = name;
      await el.updateComplete;
      const svgEl = el.shadowRoot!.querySelector("svg")!;
      expect(svgEl.children.length, name).toBeGreaterThan(0);
      expect(svgEl.innerHTML, `${name} should not hit default fallback`).not.toBe(fallbackMarkup);
    }
  });

  it("includes all 107 ported general-purpose icons and preserves existing Lustrous-only icons", () => {
    const catalog = new Set<string>(LUSTROUS_ICON_NAMES);
    expect(PORTED_CLEAN_ICONS.length).toBe(107);
    for (const name of PORTED_CLEAN_ICONS) {
      expect(catalog.has(name), name).toBe(true);
    }
    for (const kept of [
      "archive", "arrowUpward", "bell", "bookmark", "calendar", "clock", "delete", "download",
      "edit", "filter", "globe", "lightMode", "mail", "moreHoriz", "settings", "unlock",
    ]) {
      expect(catalog.has(kept), kept).toBe(true);
    }
    const extHost = document.createElement("div");
    render(renderIcon("ExternalLink"), extHost);
    expect(extHost.querySelector("svg")!.children.length).toBeGreaterThan(0);
  });

  it("renders filled artwork for LUSTROUS_FILLED_ICON_NAMES and falls back to stroked paths otherwise", async () => {
    const catalog = new Set<string>(LUSTROUS_ICON_NAMES);
    expect(LUSTROUS_FILLED_ICON_NAMES.size).toBe(24);
    for (const required of ["bolt", "bookmarkSpark", "stop", "star", "favorite", "pin", "checkCircle"] as const) {
      expect(LUSTROUS_FILLED_ICON_NAMES.has(required), required).toBe(true);
    }
    for (const name of LUSTROUS_FILLED_ICON_NAMES) {
      expect(catalog.has(name), name).toBe(true);
      const host = document.createElement("div");
      render(renderIcon(name, "m", undefined, true), host);
      const svgEl = host.querySelector("svg")!;
      expect(svgEl.classList.contains("lustrous-icon-filled"), name).toBe(true);
      expect(svgEl.children.length, name).toBeGreaterThan(0);
      for (const child of svgEl.children) {
        expect(child.getAttribute("fill"), name).toBe("currentColor");
        expect(child.getAttribute("stroke"), name).toBe("none");
      }
    }

    const filledEl = await fixture<LustrousIcon>(`<lustrous-icon name="star" filled></lustrous-icon>`);
    expect(filledEl.filled).toBe(true);
    expect(filledEl.hasAttribute("filled")).toBe(true);
    expect(filledEl.shadowRoot!.querySelector("svg")!.classList.contains("lustrous-icon-filled")).toBe(true);

    const strokedHost = document.createElement("div");
    const fallbackHost = document.createElement("div");
    render(renderIcon("search", "m", undefined, false), strokedHost);
    render(renderIcon("search", "m", undefined, true), fallbackHost);
    expect(fallbackHost.querySelector("svg")!.classList.contains("lustrous-icon-filled")).toBe(false);
    expect(fallbackHost.querySelector("svg")!.innerHTML).toBe(strokedHost.querySelector("svg")!.innerHTML);
  });

  it("ignores inherited Object.prototype keys when filled is enabled", async () => {
    const protoKeys = [
      "__proto__",
      "valueOf",
      "hasOwnProperty",
      "toLocaleString",
      "toString",
      "constructor",
    ] as const;

    for (const key of protoKeys) {
      const strokedHost = document.createElement("div");
      const filledHost = document.createElement("div");
      render(renderIcon(key, "m", undefined, false), strokedHost);
      expect(() => render(renderIcon(key, "m", undefined, true), filledHost), key).not.toThrow();
      const strokedSvg = strokedHost.querySelector("svg")!;
      const filledSvg = filledHost.querySelector("svg")!;
      expect(filledSvg.classList.contains("lustrous-icon-filled"), key).toBe(false);
      expect(filledSvg.innerHTML, key).toBe(strokedSvg.innerHTML);
    }

    const wrap = await fixture<HTMLDivElement>(`<div></div>`);
    render(html`<lustrous-icon .name=${"toString"} filled></lustrous-icon>`, wrap);
    const el = wrap.querySelector<LustrousIcon>("lustrous-icon")!;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("svg")!.classList.contains("lustrous-icon-filled")).toBe(false);
  });

  it("supports runtime custom icons via registerLustrousIcons() including RTL mirroring", async () => {
    registerLustrousIcons({
      customArrow: {
        paths: svg`<path id="custom-p" d="M4 12h16" />`,
        directional: true,
      },
    });
    const wrap = await fixture<HTMLDivElement>(`<div dir="rtl"><lustrous-icon name="customArrow"></lustrous-icon></div>`);
    const icon = wrap.querySelector("lustrous-icon")!;
    await icon.updateComplete;
    const svgEl = icon.shadowRoot!.querySelector("svg")!;
    expect(svgEl.querySelector("#custom-p")).not.toBeNull();
    expect(svgEl.classList.contains("lustrous-icon-directional")).toBe(true);
    expect(css(svgEl, "transform")).not.toBe("none");
  });

  it("mirrors built-in backspace and formatListBulleted in RTL while leaving formatListNumbered unmirrored", async () => {
    expect(LUSTROUS_DIRECTIONAL_ICONS.has("backspace")).toBe(true);
    expect(LUSTROUS_DIRECTIONAL_ICONS.has("formatListBulleted")).toBe(true);
    expect(LUSTROUS_DIRECTIONAL_ICONS.has("formatListNumbered")).toBe(false);

    const wrap = await fixture<HTMLDivElement>(
      `<div dir="rtl"><lustrous-icon name="backspace"></lustrous-icon><lustrous-icon name="formatListBulleted"></lustrous-icon><lustrous-icon name="formatListNumbered"></lustrous-icon></div>`,
    );
    const [backspace, bulleted, numbered] = [...wrap.querySelectorAll<LustrousIcon>("lustrous-icon")];
    await Promise.all([backspace.updateComplete, bulleted.updateComplete, numbered.updateComplete]);
    expect(backspace.shadowRoot!.querySelector("svg")!.classList.contains("lustrous-icon-directional")).toBe(true);
    expect(bulleted.shadowRoot!.querySelector("svg")!.classList.contains("lustrous-icon-directional")).toBe(true);
    expect(css(bulleted.shadowRoot!.querySelector("svg")!, "transform")).toBe("matrix(-1, 0, 0, 1, 0, 0)");
    expect(numbered.shadowRoot!.querySelector("svg")!.classList.contains("lustrous-icon-directional")).toBe(false);
    expect(css(numbered.shadowRoot!.querySelector("svg")!, "transform")).toBe("none");
  });

  it("marks inline-end icons (collapseEnd) with lustrous-icon-inline-end and shares sideNav geometry", async () => {
    expect(LUSTROUS_INLINE_END_ICONS.has("collapseEnd")).toBe(true);
    expect(isInlineEndIcon("collapseEnd")).toBe(true);
    expect(isInlineEndIcon("sideNav")).toBe(false);
    expect(LUSTROUS_DIRECTIONAL_ICONS.has("collapseEnd")).toBe(false);
    expect(LUSTROUS_DIRECTIONAL_ICONS.has("sideNav")).toBe(true);

    const wrap = await fixture<HTMLDivElement>(
      `<div><lustrous-icon name="collapseEnd"></lustrous-icon><lustrous-icon name="sideNav"></lustrous-icon></div>`,
    );
    const [endIcon, startIcon] = [...wrap.querySelectorAll<LustrousIcon>("lustrous-icon")];
    await Promise.all([endIcon.updateComplete, startIcon.updateComplete]);
    const endSvg = endIcon.shadowRoot!.querySelector("svg")!;
    const startSvg = startIcon.shadowRoot!.querySelector("svg")!;
    expect(endSvg.classList.contains("lustrous-icon-inline-end")).toBe(true);
    expect(endSvg.classList.contains("lustrous-icon-directional")).toBe(false);
    expect(startSvg.classList.contains("lustrous-icon-directional")).toBe(true);
    expect(startSvg.classList.contains("lustrous-icon-inline-end")).toBe(false);
    expect(endSvg.innerHTML.trim()).toBe(startSvg.innerHTML.trim());
  });

  it("applies lustrous-icon-<size> class and respects --lustrous-icon-size-m override", async () => {
    const el = await fixture<LustrousIcon>(
      `<lustrous-icon name="search" size="m" style="--lustrous-icon-size-m: 36px;"></lustrous-icon>`,
    );
    const svgEl = el.shadowRoot!.querySelector("svg")!;
    expect(svgEl.classList.contains("lustrous-icon-m")).toBe(true);
    expect(svgEl.getAttribute("width")).toBe("24");
    expect(svgEl.getAttribute("height")).toBe("24");
    expect(css(svgEl, "width")).toBe("36px");
    expect(css(svgEl, "height")).toBe("36px");

    const numHost = await fixture<HTMLDivElement>(`<div></div>`);
    render(renderIcon("search", 28), numHost);
    const numSvg = numHost.querySelector("svg")!;
    expect(numSvg.getAttribute("width")).toBe("28");
    expect([...numSvg.classList].some((c) => c.startsWith("lustrous-icon-") && c !== "lustrous-icon-directional")).toBe(
      false,
    );
  });
});
