import { afterEach, describe, expect, it } from "vitest";
import { installLustrousFonts } from "./fonts.js";

function removeInstalledFonts(doc: Document = document): void {
  for (const el of doc.querySelectorAll("style[data-lustrous-fonts]")) {
    el.remove();
  }
}

describe("installLustrousFonts", () => {
  afterEach(() => {
    removeInstalledFonts();
  });

  it("installs default @font-face rules and is idempotent", () => {
    installLustrousFonts(undefined, document);
    const styles = document.querySelectorAll("style[data-lustrous-fonts]");
    expect(styles).toHaveLength(1);

    const text = styles[0].textContent ?? "";
    expect(text).toContain("GoogleSansFlex-latin.woff2");
    expect(text).toContain("GoogleSansCode-latin.woff2");
    expect(text).toContain("GoogleSansCode-Italic-latin.woff2");

    // Calling again should not inject a second stylesheet.
    installLustrousFonts("https://cdn.example.com/other/", document);
    expect(document.querySelectorAll("style[data-lustrous-fonts]")).toHaveLength(1);
    expect(document.querySelector("style[data-lustrous-fonts]")?.textContent).toBe(text);
  });

  it("accepts relative paths, http:, https:, URL objects, and preserves query strings", () => {
    installLustrousFonts("/static/fonts", document);
    let text = document.querySelector("style[data-lustrous-fonts]")?.textContent ?? "";
    expect(text).toContain(`url("${location.origin}/static/fonts/GoogleSansFlex-latin.woff2")`);

    removeInstalledFonts();
    installLustrousFonts("http://fonts.example.test/assets/", document);
    text = document.querySelector("style[data-lustrous-fonts]")?.textContent ?? "";
    expect(text).toContain('url("http://fonts.example.test/assets/GoogleSansCode-latin.woff2")');

    removeInstalledFonts();
    const customUrl = new URL("https://cdn.example.test/fonts?v=2#ignored");
    installLustrousFonts(customUrl, document);
    text = document.querySelector("style[data-lustrous-fonts]")?.textContent ?? "";
    expect(text).toContain('url("https://cdn.example.test/fonts/GoogleSansFlex-latin.woff2?v=2")');
    expect(text).not.toContain("#ignored");
    expect(customUrl.href).toBe("https://cdn.example.test/fonts?v=2#ignored");
  });

  it("falls back to import.meta.url when doc.baseURI is about:blank", () => {
    const detached = document.implementation.createHTMLDocument("detached");
    expect(detached.baseURI).toBe("about:blank");

    installLustrousFonts("/custom-fonts/", detached);
    const style = detached.querySelector("style[data-lustrous-fonts]");
    expect(style).not.toBeNull();
    expect(style?.textContent).toContain("/custom-fonts/GoogleSansFlex-latin.woff2");
  });

  it("is a safe no-op when doc is undefined (SSR)", () => {
    expect(() => installLustrousFonts("https://cdn.example.test/fonts/", undefined)).not.toThrow();
  });

  it("rejects disallowed URL schemes without injecting a stylesheet", () => {
    const disallowed = [
      "javascript:alert(1)",
      "data:text/css,body{color:red}",
      "blob:https://example.com/uuid",
      "file:///etc/passwd",
    ];

    for (const url of disallowed) {
      expect(() => installLustrousFonts(url, document), url).toThrow(TypeError);
      expect(document.querySelector("style[data-lustrous-fonts]"), url).toBeNull();
    }
  });

  it("rejects raw control characters and newlines without injecting a stylesheet", () => {
    const withControls = [
      `${location.origin}/fonts/\nbody { --css-inject-marker: injected; }`,
      `${location.origin}/fonts/\r\nbody { --css-inject-marker: injected; }`,
      `${location.origin}/fonts/\u0000`,
    ];

    for (const url of withControls) {
      expect(() => installLustrousFonts(url, document)).toThrow(TypeError);
      expect(document.querySelector("style[data-lustrous-fonts]")).toBeNull();
    }
  });

  it("prevents CSS breakout payloads from injecting document-level CSS rules", () => {
    const payloads = [
      `${location.origin}/fonts/") } body { --css-inject-marker: injected; } /*`,
      `${location.origin}/fonts/?q=\\") } body { --css-inject-marker: injected; } /*`,
      `${location.origin}/fonts/?q=\\`,
    ];

    for (const payload of payloads) {
      removeInstalledFonts();
      try {
        installLustrousFonts(payload, document);
      } catch {
        // Throwing a validation error is also safe.
      }

      const marker = getComputedStyle(document.body).getPropertyValue("--css-inject-marker").trim();
      expect(marker).not.toBe("injected");

      const style = document.querySelector<HTMLStyleElement>("style[data-lustrous-fonts]");
      if (style?.sheet) {
        expect(style.sheet.cssRules).toHaveLength(3);
        for (const rule of Array.from(style.sheet.cssRules)) {
          expect(rule).toBeInstanceOf(CSSFontFaceRule);
        }
      }
    }
  });
});
