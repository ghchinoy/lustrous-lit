import { describe, expect, it, vi } from "vitest";
import { css, fixture, setViewport } from "../../test/fixture.js";
import "./lustrous-elicitation.js";
import type { LustrousElicitation, LustrousElicitationSelectEvent } from "./lustrous-elicitation.js";

const cards = (el: LustrousElicitation) => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>("[part=card]")];

describe("lustrous-elicitation", () => {
  it("single: heading and an end-aligned tonal action", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousElicitation>(
      `<lustrous-elicitation variant="single" heading="Want a summary?" button-text="Summarize"></lustrous-elicitation>`,
    );
    expect(css(el.shadowRoot!.querySelector("h3")!, "font-size")).toBe("18px");
    const btn = el.shadowRoot!.querySelector("lustrous-button")!;
    expect(btn.variant).toBe("tonal");
    expect(btn.icon).toBe("arrowForward");
    const onAction = vi.fn();
    el.addEventListener("lustrous-action", (e) => onAction((e as CustomEvent<{ action: "primary" }>).detail));
    btn.shadowRoot!.querySelector("button")!.click();
    expect(onAction).toHaveBeenCalledWith({ action: "primary" });
  });

  it("binary: two surface-dim cards that report their index and item", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousElicitation>(`<lustrous-elicitation variant="binary"></lustrous-elicitation>`);
    el.items = [{ label: "Formal" }, { label: "Friendly", icon: "autoAwesome" }];
    await el.updateComplete;
    const [a, b] = cards(el);
    expect(css(a, "background-color")).toBe("rgb(241, 245, 249)");
    expect(css(a, "border-top-left-radius")).toBe("20px");
    expect(css(el.shadowRoot!.querySelector(".grid")!, "grid-template-columns").split(" ")).toHaveLength(2);
    const onSelect = vi.fn();
    el.addEventListener("lustrous-select", ((e: LustrousElicitationSelectEvent) => onSelect(e.detail)) as EventListener);
    b.click();
    expect(onSelect).toHaveBeenCalledWith({
      index: 1,
      item: { label: "Friendly", icon: "autoAwesome" },
    });
  });

  it("multiple: three columns on desktop, one row-layout column on mobile", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousElicitation>(`<lustrous-elicitation variant="multiple"></lustrous-elicitation>`);
    el.items = [{ label: "A" }, { label: "B" }, { label: "C" }];
    await el.updateComplete;
    const grid = el.shadowRoot!.querySelector(".grid")!;
    await expect.poll(() => css(grid, "grid-template-columns").split(" ").length).toBe(3);
    await setViewport(400, 800);
    await expect.poll(() => css(grid, "grid-template-columns").split(" ").length).toBe(1);
    await expect.poll(() => css(cards(el)[0], "flex-direction")).toBe("row");
    await expect.poll(() => css(cards(el)[0].querySelector(".icon")!, "align-self")).toBe("center");
  });

  it("estimates prose direction and isolates technical tokens in heading and card labels", async () => {
    const el = await fixture<LustrousElicitation>(
      `<lustrous-elicitation variant="binary" heading="Google Workspace הוא כלי מעולה עם C++."></lustrous-elicitation>`,
    );
    el.items = [{ label: "פיתוח ב-C++ ושימוש ב-foo() בענן" }, { label: "React 19 in English" }];
    await el.updateComplete;
    const h3 = el.shadowRoot!.querySelector("h3")!;
    expect(h3.getAttribute("dir")).toBe("rtl");
    expect(h3.querySelector("bdi")?.textContent).toBe("C++");

    const [rtlCard, ltrCard] = cards(el);
    const rtlLabel = rtlCard.querySelector(".label")!;
    expect(rtlLabel.getAttribute("dir")).toBe("rtl");
    expect([...rtlLabel.querySelectorAll("bdi")].map((b) => b.textContent)).toEqual(["C++", "foo()"]);

    const ltrLabel = ltrCard.querySelector(".label")!;
    expect(ltrLabel.getAttribute("dir")).toBe("ltr");
    expect(ltrLabel.querySelectorAll("bdi")).toHaveLength(0);
  });

  it("uses ButtonBorder at rest and Highlight on hover/focus-visible for cards in forced-colors mode", async () => {
    const el = await fixture<LustrousElicitation>(`<lustrous-elicitation variant="binary"></lustrous-elicitation>`);
    const rules = el.shadowRoot!.adoptedStyleSheets
      .flatMap((s) => [...s.cssRules].map((r) => r.cssText))
      .join("\n")
      .toLowerCase();
    expect(rules).toContain("forced-colors: active");
    expect(rules).toContain("1px solid buttonborder");
    expect(rules).toContain("border-color: highlight");
  });
});
