import { afterEach, describe, expect, it } from "vitest";
import { installLustrousFonts } from "./fonts.js";

interface ParsedFontFace {
  family: string;
  file: string;
  weight: string;
  stretch: string;
  style: string;
  display: string;
  unicodeRange: string;
}

function parseFontFaces(cssText: string): ParsedFontFace[] {
  const blocks = [...cssText.matchAll(/@font-face\s*\{([^}]+)\}/g)].map((m) => m[1]);
  return blocks.map((block) => {
    const get = (prop: string) => {
      const m = block.match(new RegExp(`${prop}:\\s*([^;]+);`));
      return m ? m[1].trim() : "";
    };
    const srcMatch = block.match(/url\(["']?[^"')]*\/([^"')/]+\.woff2)["']?\)/);
    return {
      family: get("font-family").replace(/^["']|["']$/g, ""),
      file: srcMatch ? srcMatch[1] : "",
      weight: get("font-weight"),
      stretch: get("font-stretch"),
      style: get("font-style"),
      display: get("font-display"),
      unicodeRange: get("unicode-range"),
    };
  });
}

const EXPECTED_FILES = [
  "GoogleSansFlex-latin-ext.woff2",
  "GoogleSansFlex-latin.woff2",
  "GoogleSansCode-latin-ext.woff2",
  "GoogleSansCode-latin.woff2",
  "GoogleSansCode-Italic-latin-ext.woff2",
  "GoogleSansCode-Italic-latin.woff2",
] as const;

// Size budgets (bytes) that fail if an unsplit monolithic font (e.g. 369 KiB Flex) is reintroduced.
const FONT_SIZE_BUDGETS: Record<(typeof EXPECTED_FILES)[number], number> = {
  "GoogleSansFlex-latin.woff2": 140 * 1024,
  "GoogleSansFlex-latin-ext.woff2": 85 * 1024,
  "GoogleSansCode-latin.woff2": 40 * 1024,
  "GoogleSansCode-latin-ext.woff2": 35 * 1024,
  "GoogleSansCode-Italic-latin.woff2": 45 * 1024,
  "GoogleSansCode-Italic-latin-ext.woff2": 40 * 1024,
};

describe("Lustrous bundled fonts & installLustrousFonts()", () => {
  afterEach(() => {
    document.querySelectorAll("style[data-lustrous-fonts]").forEach((el) => el.remove());
  });

  it("declares split latin and latin-ext @font-face rules with unicode-range and clamped axes in fonts/lustrous-fonts.css", async () => {
    const cssUrl = new URL("../../fonts/lustrous-fonts.css?direct", import.meta.url);
    const res = await fetch(cssUrl);
    expect(res.ok).toBe(true);
    const cssText = await res.text();
    const faces = parseFontFaces(cssText);

    expect(faces).toHaveLength(6);
    expect(faces.map((f) => f.file)).toEqual([...EXPECTED_FILES]);

    for (const face of faces) {
      expect(face.display, `${face.file} font-display`).toBe("swap");
      expect(face.unicodeRange, `${face.file} unicode-range`).toMatch(/^U\+[0-9A-F]{4}/);
      if (face.family === "Google Sans Flex") {
        expect(face.weight, `${face.file} clamped font-weight`).toBe("400 700");
        expect(face.stretch, `${face.file} clamped font-stretch`).toBe("98% 100%");
      } else {
        expect(face.family).toBe("Google Sans Code");
        expect(face.weight, `${face.file} font-weight`).toBe("300 800");
      }
    }
  });

  it("installLustrousFonts() mirrors every @font-face rule, unicode-range, and clamped axis descriptor from fonts/lustrous-fonts.css", async () => {
    const cssUrl = new URL("../../fonts/lustrous-fonts.css?direct", import.meta.url);
    const cssText = await (await fetch(cssUrl)).text();
    const cssFaces = parseFontFaces(cssText);

    const doc = document.implementation.createHTMLDocument("fonts-test");
    installLustrousFonts("/static/fonts", doc);
    // Idempotent second call
    installLustrousFonts("/other/path/", doc);

    const styles = doc.querySelectorAll("style[data-lustrous-fonts]");
    expect(styles).toHaveLength(1);
    const injectedText = styles[0].textContent ?? "";
    expect(injectedText).toContain('url("/static/fonts/GoogleSansFlex-latin.woff2")');
    expect(injectedText).toContain('url("/static/fonts/GoogleSansFlex-latin-ext.woff2")');

    const injectedFaces = parseFontFaces(injectedText);
    expect(injectedFaces).toEqual(cssFaces);
  });

  it("keeps every bundled WOFF2 subset within its transfer-size budget", async () => {
    for (const file of EXPECTED_FILES) {
      const url = new URL(`../../fonts/${file}`, import.meta.url);
      const res = await fetch(url);
      expect(res.ok, `missing bundled font ${file}`).toBe(true);
      const bytes = (await res.arrayBuffer()).byteLength;
      expect(bytes, `${file} should be non-empty`).toBeGreaterThan(1024);
      expect(
        bytes,
        `${file} (${bytes} bytes) exceeded budget (${FONT_SIZE_BUDGETS[file]} bytes)`,
      ).toBeLessThanOrEqual(FONT_SIZE_BUDGETS[file]);
    }
  });

  it("loads Google Sans Flex latin and latin-ext subsets via document.fonts on demand", async () => {
    installLustrousFonts();
    const latinLoaded = await document.fonts.load('400 16px "Google Sans Flex"', "Hello Lustrous 123");
    expect(latinLoaded.length).toBeGreaterThanOrEqual(1);
    expect(latinLoaded.every((f) => f.status === "loaded")).toBe(true);

    const extLoaded = await document.fonts.load('400 16px "Google Sans Flex"', "Łódź Șț Tiếng Việt ệ ổ ử");
    expect(extLoaded.length).toBeGreaterThanOrEqual(1);
    expect(extLoaded.every((f) => f.status === "loaded")).toBe(true);
  });
});
