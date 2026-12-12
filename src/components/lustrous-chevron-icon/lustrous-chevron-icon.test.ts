import { render } from "lit";
import { describe, expect, it } from "vitest";
import { fixture } from "../../test/fixture.js";
import { renderChevron, type LustrousChevronIcon } from "./lustrous-chevron-icon.js";
import "./lustrous-chevron-icon.js";

describe("lustrous-chevron-icon", () => {
  it("toggles expanded class on state change", async () => {
    const el = await fixture<LustrousChevronIcon>(`<lustrous-chevron-icon direction="end"></lustrous-chevron-icon>`);
    const span = el.shadowRoot!.querySelector(".lustrous-chevron")!;
    expect(span.classList.contains("expanded")).toBe(false);
    el.expanded = true;
    await el.updateComplete;
    expect(span.classList.contains("expanded")).toBe(true);
  });

  it("reflects filled and forwards it cleanly with stroked chevron fallback", async () => {
    const el = await fixture<LustrousChevronIcon>(`<lustrous-chevron-icon size="m" filled></lustrous-chevron-icon>`);
    expect(el.filled).toBe(true);
    expect(el.hasAttribute("filled")).toBe(true);
    const svgEl = el.shadowRoot!.querySelector("svg")!;
    expect(svgEl.getAttribute("width")).toBe("24");
    expect(svgEl.classList.contains("lustrous-icon-filled")).toBe(false);

    const host = document.createElement("div");
    render(renderChevron(true, "m", "down", "Collapse", true), host);
    const renderedSvg = host.querySelector("svg")!;
    expect(renderedSvg.getAttribute("role")).toBe("img");
    expect(renderedSvg.getAttribute("aria-label")).toBe("Collapse");
    expect(renderedSvg.classList.contains("lustrous-icon-filled")).toBe(false);
  });
});
