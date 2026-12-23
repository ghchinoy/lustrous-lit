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

  it("keeps supporting-text and error outside label name calculation, supports error alert, and skips validity when disabled", async () => {
    const form = await fixture<HTMLFormElement>(`
      <form>
        <fieldset>
          <lustrous-checkbox
            name="policy"
            required
            supporting-text="Required for account creation"
            error="You must accept the policy"
          >Accept policy</lustrous-checkbox>
        </fieldset>
      </form>
    `);
    const cb = form.querySelector<LustrousCheckbox>("lustrous-checkbox")!;
    const fieldset = form.querySelector("fieldset")!;
    await cb.updateComplete;

    const input = cb.shadowRoot!.querySelector<HTMLInputElement>("input[type=checkbox]")!;
    const supporting = cb.shadowRoot!.querySelector<HTMLElement>(".supporting")!;
    const errorEl = cb.shadowRoot!.querySelector<HTMLElement>(".error-text")!;

    // Supporting text and error text must NOT be descendants of any <label>
    expect(supporting.closest("label")).toBeNull();
    expect(errorEl.closest("label")).toBeNull();
    expect(errorEl.getAttribute("role")).toBe("alert");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(`${errorEl.id} ${supporting.id}`);

    // Label text remains only the slotted label
    const labelTexts = [...cb.shadowRoot!.querySelectorAll("label")]
      .map((l) => l.textContent?.trim() ?? "")
      .join(" ")
      .trim();
    expect(labelTexts).not.toContain("Required for account creation");
    expect(labelTexts).not.toContain("You must accept the policy");

    // Disabled and fieldset disabled skip setValidity
    expect(form.checkValidity()).toBe(false);
    expect(cb.validity?.valueMissing).toBe(true);

    cb.disabled = true;
    await cb.updateComplete;
    expect(cb.validity?.valid).toBe(true);
    expect(form.checkValidity()).toBe(true);

    cb.disabled = false;
    await cb.updateComplete;
    expect(cb.validity?.valueMissing).toBe(true);

    fieldset.disabled = true;
    await cb.updateComplete;
    expect(cb.validity?.valid).toBe(true);
    expect(form.checkValidity()).toBe(true);
  });
});
