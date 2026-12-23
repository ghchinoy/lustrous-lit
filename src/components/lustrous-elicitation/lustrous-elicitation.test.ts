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

  it("auto-infers binary (2 items) and multiple (3+ items) when variant is omitted", async () => {
    await setViewport(1200, 800);
    const two = await fixture<LustrousElicitation>(`<lustrous-elicitation heading="Pick one"></lustrous-elicitation>`);
    two.items = [{ label: "Formal" }, { label: "Friendly" }];
    await two.updateComplete;
    expect(two.shadowRoot!.querySelector("lustrous-button")).toBeNull();
    expect(cards(two)).toHaveLength(2);
    expect(css(two.shadowRoot!.querySelector(".grid")!, "grid-template-columns").split(" ")).toHaveLength(2);

    const three = await fixture<LustrousElicitation>(`<lustrous-elicitation heading="Next steps"></lustrous-elicitation>`);
    three.items = [{ label: "A" }, { label: "B" }, { label: "C" }];
    await three.updateComplete;
    expect(three.shadowRoot!.querySelector("lustrous-button")).toBeNull();
    expect(cards(three)).toHaveLength(3);
    const grid = three.shadowRoot!.querySelector(".grid")!;
    await expect.poll(() => css(grid, "grid-template-columns").split(" ").length).toBe(3);

    await setViewport(400, 800);
    await expect.poll(() => css(grid, "grid-template-columns").split(" ").length).toBe(1);
    await expect.poll(() => css(cards(three)[0], "flex-direction")).toBe("row");
  });

  it("guarantees an accessible name on the single button and warns on misuse", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      // Explicit button-text does not set redundant aria-label and emits no warning.
      const labeled = await fixture<LustrousElicitation>(
        `<lustrous-elicitation heading="Want a summary?" button-text="Summarize"></lustrous-elicitation>`,
      );
      const labeledBtn = labeled.shadowRoot!.querySelector("lustrous-button")!;
      expect(labeledBtn.hasAttribute("aria-label")).toBe(false);
      expect(warn).not.toHaveBeenCalled();

      // Explicit button-aria-label provides the accessible name without warning.
      const ariaLabeled = await fixture<LustrousElicitation>(
        `<lustrous-elicitation variant="single" button-aria-label="Run action"></lustrous-elicitation>`,
      );
      const ariaBtn = ariaLabeled.shadowRoot!.querySelector("lustrous-button")!;
      expect(ariaBtn.getAttribute("aria-label")).toBe("Run action");
      expect(ariaBtn.shadowRoot!.querySelector("button")!.getAttribute("aria-label")).toBe("Run action");
      expect(warn).not.toHaveBeenCalled();

      // Missing button-text and button-aria-label falls back to heading and warns once.
      const fromHeading = await fixture<LustrousElicitation>(
        `<lustrous-elicitation variant="single" heading="Summarize this thread"></lustrous-elicitation>`,
      );
      const headingBtn = fromHeading.shadowRoot!.querySelector("lustrous-button")!;
      expect(headingBtn.getAttribute("aria-label")).toBe("Summarize this thread");
      expect(warn).toHaveBeenCalledTimes(1);

      // Missing button-text, button-aria-label, and heading falls back to localized "Continue".
      warn.mockClear();
      const bare = await fixture<LustrousElicitation>(`<lustrous-elicitation variant="single"></lustrous-elicitation>`);
      const bareBtn = bare.shadowRoot!.querySelector("lustrous-button")!;
      expect(bareBtn.getAttribute("aria-label")).toBe("Continue");
      expect(warn).toHaveBeenCalledTimes(1);

      // Explicit variant="single" with populated .items warns while honoring explicit variant.
      warn.mockClear();
      const conflict = await fixture<LustrousElicitation>(
        `<lustrous-elicitation variant="single" button-text="Continue"></lustrous-elicitation>`,
      );
      conflict.items = [{ label: "A" }, { label: "B" }];
      await conflict.updateComplete;
      expect(cards(conflict)).toHaveLength(0);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it("supports configurable heading-level (2–6) and defaults to h3", async () => {
    const h2El = await fixture<LustrousElicitation>(
      `<lustrous-elicitation heading="Choose a path" heading-level="2" button-text="Go"></lustrous-elicitation>`,
    );
    expect(h2El.shadowRoot!.querySelector("h2")?.textContent).toBe("Choose a path");
    expect(h2El.shadowRoot!.querySelector("h3")).toBeNull();
    expect(css(h2El.shadowRoot!.querySelector("h2")!, "font-size")).toBe("18px");

    const clamped = await fixture<LustrousElicitation>(
      `<lustrous-elicitation heading="Deep section" heading-level="9" button-text="Go"></lustrous-elicitation>`,
    );
    expect(clamped.shadowRoot!.querySelector("h6")?.textContent).toBe("Deep section");
  });
});
