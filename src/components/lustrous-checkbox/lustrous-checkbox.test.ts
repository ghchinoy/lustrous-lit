import { describe, expect, it } from "vitest";
import { fixture } from "../../test/fixture.js";
import { LustrousCheckbox } from "./lustrous-checkbox.js";

describe("lustrous-checkbox", () => {
  it("participates in FormData, clears indeterminate on toggle, and resets", async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><lustrous-checkbox name="terms" value="yes" indeterminate>Accept</lustrous-checkbox></form>`,
    );
    const cb = form.querySelector<LustrousCheckbox>("lustrous-checkbox")!;
    await cb.updateComplete;
    expect(new FormData(form).get("terms")).toBeNull();

    cb.shadowRoot!.querySelector("label")!.click();
    await cb.updateComplete;
    expect(cb.checked).toBe(true);
    expect(cb.indeterminate).toBe(false);
    expect(new FormData(form).get("terms")).toBe("yes");

    form.reset();
    await cb.updateComplete;
    expect(cb.checked).toBe(false);
  });

  it("disables forced-color-adjust on checked box and preserves hover/active over focus-visible precedence", async () => {
    const el = await fixture<LustrousCheckbox>(`<lustrous-checkbox checked>Agree</lustrous-checkbox>`);
    const rawStyles = LustrousCheckbox.styles.map((s) => s.cssText).join("\n").toLowerCase();
    expect(rawStyles).toMatch(
      /@media\s*\(forced-colors:\s*active\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\.box\.on\s*\{[^}]*forced-color-adjust:\s*none\b/,
    );
    const rules = el.shadowRoot!.adoptedStyleSheets.flatMap((s) => [...s.cssRules].map((r) => r.cssText)).join("\n").toLowerCase();
    if (CSS.supports("forced-color-adjust", "none")) {
      expect(rules).toContain("forced-color-adjust: none");
    }
    expect(rules).toContain("label:active .box");
    expect(rules).toContain("label:has(input:focus-visible) .box");
    expect(rules).toContain(".standalone:has(input:focus-visible):not(:hover)");
    expect(rules).toContain(".row:has(input:focus-visible):not(:hover)");
    expect(rules).toContain("border-color: highlight");
  });
});
