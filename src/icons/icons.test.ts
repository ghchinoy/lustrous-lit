import { render } from "lit";
import { afterEach, describe, expect, it } from "vitest";
import * as iconBarrel from "./index.js";
import { LUSTROUS_FILLED_ICON_NAMES, LUSTROUS_ICON_NAMES } from "./names.js";
import {
  clearCustomLustrousIcons,
  registerLustrousIcons,
  renderIcon,
  type LustrousCustomIconDefinition,
} from "./runtime.js";
import "../components/lustrous-chevron-icon/lustrous-chevron-icon.js";

function renderSvgSnapshot(name: string, filled = false): string {
  const host = document.createElement("div");
  render(renderIcon(name, "m", undefined, filled), host);
  return host.querySelector("svg")!.outerHTML;
}

describe("tree-shakeable icons and runtime parity", () => {
  afterEach(() => {
    clearCustomLustrousIcons();
  });

  it("only registers chevronDown when lustrous-chevron-icon is imported without the full catalog", () => {
    const fallback = renderSvgSnapshot("__unknown_icon__");
    const chevron = renderSvgSnapshot("chevronDown");
    expect(chevron).not.toBe(fallback);
    // Unrelated core icons should not be registered by lustrous-chevron-icon
    expect(renderSvgSnapshot("trophy")).toBe(fallback);
    expect(renderSvgSnapshot("ramenDining")).toBe(fallback);
    expect(renderSvgSnapshot("sportsSoccer")).toBe(fallback);
  });

  it("renders identical SVG markup for all 303 core icons and 24 filled overrides via per-icon modules vs full catalog", async () => {
    const fallback = renderSvgSnapshot("__unknown_icon__");
    const perIconStroked = new Map<string, string>();
    const perIconFilled = new Map<string, string>();

    // 1. Register each core icon individually from the barrel via registerLustrousIcons()
    for (const name of LUSTROUS_ICON_NAMES) {
      const def = (iconBarrel as Record<string, unknown>)[name] as LustrousCustomIconDefinition | undefined;
      expect(def, `missing barrel export for ${name}`).toBeDefined();
      clearCustomLustrousIcons();
      registerLustrousIcons({ [name]: def! });

      const stroked = renderSvgSnapshot(name, false);
      expect(stroked, `${name} should not fall back`).not.toBe(fallback);
      perIconStroked.set(name, stroked);

      if (LUSTROUS_FILLED_ICON_NAMES.has(name)) {
        const filled = renderSvgSnapshot(name, true);
        expect(filled, `${name} filled should differ from stroked`).not.toBe(stroked);
        expect(filled).toContain("lustrous-icon-filled");
        perIconFilled.set(name, filled);
      }
    }

    // 2. Now load the full-catalog compatibility entry and compare every single icon
    clearCustomLustrousIcons();
    await import("./all.js");

    for (const name of LUSTROUS_ICON_NAMES) {
      expect(renderSvgSnapshot(name, false), `stroked parity for ${name}`).toBe(perIconStroked.get(name));
      if (LUSTROUS_FILLED_ICON_NAMES.has(name)) {
        expect(renderSvgSnapshot(name, true), `filled parity for ${name}`).toBe(perIconFilled.get(name));
      }
    }
  });
});
