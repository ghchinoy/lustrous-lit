import { describe, expect, it } from "vitest";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousBadge } from "./lustrous-badge.js";
import "./lustrous-badge.js";

const pill = (el: LustrousBadge) => el.shadowRoot!.querySelector<HTMLElement>("[part=badge]")!;
const color = async (value: string) =>
  css(await fixture<HTMLElement>(`<div style="background: ${value}"></div>`), "background-color");

describe("lustrous-badge", () => {
  it("renders tone class and optional icon", async () => {
    const el = await fixture<LustrousBadge>(`<lustrous-badge tone="cobalt" icon="bolt">Active</lustrous-badge>`);
    const p = pill(el);
    expect(p.classList.contains("tone-cobalt")).toBe(true);
    expect(p.querySelector("svg")).not.toBeNull();
  });

  it("variant='inverse' uses on-surface background and surface text for default tone without overriding semantic or categorical tones", async () => {
    const el = await fixture<LustrousBadge>(`<lustrous-badge variant="inverse">Inverse</lustrous-badge>`);
    expect(el.getAttribute("variant")).toBe("inverse");
    const p = pill(el);
    expect(css(p, "background-color")).toBe(await color("var(--lustrous-color-on-surface)"));
    expect(css(p, "color")).toBe(await color("var(--lustrous-color-surface)"));
    expect(p.style.length).toBe(0);

    const hostTokenProps = el.shadowRoot!.adoptedStyleSheets
      .flatMap((s) => [...s.cssRules])
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && /^:host(\([^)]*\))?$/.test(r.selectorText.trim()))
      .flatMap((r) => [...r.style].filter((prop) => prop.startsWith("--lustrous-")));
    expect(hostTokenProps).toEqual([]);

    const pos = await fixture<LustrousBadge>(`<lustrous-badge tone="positive" variant="inverse">OK</lustrous-badge>`);
    expect(css(pill(pos), "background-color")).toBe(await color("var(--lustrous-color-positive-container)"));
  });

  it("size='compact' renders a 12px uppercase bold trimmed pill without inline styles", async () => {
    const el = await fixture<LustrousBadge>(`<lustrous-badge size="compact">New</lustrous-badge>`);
    expect(el.getAttribute("size")).toBe("compact");
    const p = pill(el);
    expect(css(p, "min-height")).toBe("12px");
    expect(css(p, "padding-top")).toBe("2px");
    expect(css(p, "padding-left")).toBe("4px");
    expect(css(p, "font-size")).toBe("8px");
    expect(css(p, "font-weight")).toBe("700");
    expect(css(p, "text-transform")).toBe("uppercase");
    const label = p.querySelector<HTMLElement>(".compact-label")!;
    expect(label).toBeTruthy();
    expect(css(label, "display")).toBe("block");
    expect(label.hasAttribute("style")).toBe(false);
  });
});
