import { describe, expect, it } from "vitest";
import "../components/lustrous-button/lustrous-button.js";
import type { LustrousButton } from "../components/lustrous-button/lustrous-button.js";
import "../components/lustrous-link/lustrous-link.js";
import type { LustrousLink } from "../components/lustrous-link/lustrous-link.js";
import "../components/lustrous-list/lustrous-list.js";
import type { LustrousListItem } from "../components/lustrous-list/lustrous-list.js";
import "../components/lustrous-menu/lustrous-menu.js";
import type { LustrousMenu } from "../components/lustrous-menu/lustrous-menu.js";
import "../components/lustrous-pressable/lustrous-pressable.js";
import type { LustrousPressable } from "../components/lustrous-pressable/lustrous-pressable.js";
import "../components/lustrous-sidebar/lustrous-sidebar.js";
import type { LustrousSidebarHeader, LustrousSidebarItem } from "../components/lustrous-sidebar/lustrous-sidebar.js";
import { fixture } from "../test/fixture.js";
import { sanitizeHref } from "./url.js";

describe("sanitizeHref", () => {
  it("returns undefined for undefined, empty, whitespace-only, and control-character-only inputs", () => {
    expect(sanitizeHref(undefined)).toBeUndefined();
    expect(sanitizeHref("")).toBeUndefined();
    expect(sanitizeHref("   \t\n\r  ")).toBeUndefined();
    expect(sanitizeHref("\u0000\u001f\u007f")).toBeUndefined();
  });

  it("allows relative URLs and path segments without a disallowed scheme", () => {
    expect(sanitizeHref("/")).toBe("/");
    expect(sanitizeHref("/docs/getting-started")).toBe("/docs/getting-started");
    expect(sanitizeHref("/docs/v1:overview")).toBe("/docs/v1:overview");
    expect(sanitizeHref("./guide")).toBe("./guide");
    expect(sanitizeHref("../parent")).toBe("../parent");
    expect(sanitizeHref("?tab=security&next=https://example.com")).toBe("?tab=security&next=https://example.com");
    expect(sanitizeHref("#section-1")).toBe("#section-1");
    expect(sanitizeHref("docs/intro.html")).toBe("docs/intro.html");
  });

  it("allows http:, https:, mailto:, tel:, and blob: URLs and trims surrounding whitespace", () => {
    expect(sanitizeHref("https://example.com/safe")).toBe("https://example.com/safe");
    expect(sanitizeHref("http://example.com/path?a=1#b")).toBe("http://example.com/path?a=1#b");
    expect(sanitizeHref("HTTPS://EXAMPLE.COM/Safe")).toBe("HTTPS://EXAMPLE.COM/Safe");
    expect(sanitizeHref("  https://example.com/trimmed  ")).toBe("https://example.com/trimmed");
    expect(sanitizeHref("mailto:support@example.com")).toBe("mailto:support@example.com");
    expect(sanitizeHref("tel:+1-555-0100")).toBe("tel:+1-555-0100");
    expect(sanitizeHref("blob:https://example.com/550e8400-e29b-41d4-a716-446655440000")).toBe(
      "blob:https://example.com/550e8400-e29b-41d4-a716-446655440000",
    );
  });

  it("rejects javascript:, vbscript:, data:, and other disallowed schemes", () => {
    const unsafe = [
      "javascript:void('lustrous-xss-marker')",
      "  JaVaScRiPt:void('lustrous-xss-marker')",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
      "java\rscript:alert(1)",
      "\u0000javascript:alert(1)",
      "\u0001\u0009JaVa\u000aScRiPt\u007f:alert(1)",
      "vbscript:msgbox(1)",
      "  VbScRiPt:msgbox(1)",
      "data:text/html,<script>alert(1)</script>",
      "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
      "file:///etc/passwd",
      "ftp://example.com/file",
    ];
    for (const url of unsafe) {
      expect(sanitizeHref(url), `expected ${JSON.stringify(url)} to be rejected`).toBeUndefined();
    }
  });

  it("rejects protocol-relative and backslash-disguised authority URLs", () => {
    expect(sanitizeHref("//evil.example/phish")).toBeUndefined();
    expect(sanitizeHref("\\\\evil.example\\phish")).toBeUndefined();
    expect(sanitizeHref("/\\evil.example/phish")).toBeUndefined();
    expect(sanitizeHref("\\/evil.example/phish")).toBeUndefined();
    expect(sanitizeHref("  //evil.example/phish")).toBeUndefined();
  });
});

describe("component anchor href sanitization", () => {
  const unsafeUrls = [
    "javascript:void('lustrous-xss-marker')",
    "  JaVaScRiPt:void('lustrous-xss-marker')",
    "java\tscript:alert(1)",
    "vbscript:msgbox(1)",
    "data:text/html,<script>alert(1)</script>",
  ];

  const safeUrls = [
    "https://example.com/safe",
    "/docs",
    "mailto:team@example.com",
    "tel:+15550100",
    "blob:https://example.com/550e8400-e29b-41d4-a716-446655440000",
  ];

  it("sanitizes href in <lustrous-link>", async () => {
    const el = await fixture<LustrousLink>(`<lustrous-link href="https://example.com/safe">Docs</lustrous-link>`);
    for (const url of unsafeUrls) {
      el.href = url;
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.href = url;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
    el.disabled = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.hasAttribute("href")).toBe(false);
  });

  it("sanitizes href in <lustrous-button>", async () => {
    const el = await fixture<LustrousButton>(`<lustrous-button href="https://example.com/safe">Open</lustrous-button>`);
    for (const url of unsafeUrls) {
      el.href = url;
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.href = url;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
    el.disabled = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.hasAttribute("href")).toBe(false);
  });

  it("sanitizes href in <lustrous-pressable>", async () => {
    const el = await fixture<LustrousPressable>(
      `<lustrous-pressable href="https://example.com/safe">Card</lustrous-pressable>`,
    );
    for (const url of unsafeUrls) {
      el.href = url;
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.href = url;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
    el.disabled = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.hasAttribute("href")).toBe(false);
  });

  it("sanitizes href in <lustrous-list-item>", async () => {
    const el = await fixture<LustrousListItem>(
      `<lustrous-list-item label="Docs" href="https://example.com/safe"></lustrous-list-item>`,
    );
    for (const url of unsafeUrls) {
      el.href = url;
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.href = url;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
    el.disabled = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.hasAttribute("href")).toBe(false);
  });

  it("sanitizes item.href in <lustrous-menu> link items", async () => {
    const el = await fixture<LustrousMenu>(`<lustrous-menu><button slot="trigger">Menu</button></lustrous-menu>`);
    for (const url of unsafeUrls) {
      el.items = [{ type: "link", label: "Untrusted", href: url }];
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.items = [{ type: "link", label: "Safe", href: url }];
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
    el.items = [{ type: "link", label: "Disabled", href: "https://example.com/safe", disabled: true }];
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.hasAttribute("href")).toBe(false);
  });

  it("sanitizes logoHref in <lustrous-sidebar-header>", async () => {
    const el = await fixture<LustrousSidebarHeader>(
      `<lustrous-sidebar-header label="Studio" logo-href="https://example.com/safe"></lustrous-sidebar-header>`,
    );
    for (const url of unsafeUrls) {
      el.logoHref = url;
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.logoHref = url;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
  });

  it("sanitizes href in <lustrous-sidebar-item>", async () => {
    const el = await fixture<LustrousSidebarItem>(
      `<lustrous-sidebar-item label="Docs" href="https://example.com/safe"></lustrous-sidebar-item>`,
    );
    for (const url of unsafeUrls) {
      el.href = url;
      await el.updateComplete;
      const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
      expect(a).toBeTruthy();
      expect(a.hasAttribute("href"), url).toBe(false);
      expect(a.protocol).not.toBe("javascript:");
    }
    for (const url of safeUrls) {
      el.href = url;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.getAttribute("href")).toBe(url);
    }
    el.disabled = true;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLAnchorElement>("a")!.hasAttribute("href")).toBe(false);
  });
});
