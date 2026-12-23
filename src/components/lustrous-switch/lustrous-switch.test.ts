import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousSwitch } from "./lustrous-switch.js";
import "./lustrous-switch.js";

const track = (el: LustrousSwitch) => el.shadowRoot!.querySelector<HTMLButtonElement>("[part=track]")!;
const thumb = (el: LustrousSwitch) => el.shadowRoot!.querySelector<HTMLElement>("[part=thumb]")!;

describe("lustrous-switch", () => {
  it("renders a role=switch button with m (52x32) and s (32x20) dimensions and 44x44 touch target", async () => {
    const el = await fixture<LustrousSwitch>(`<lustrous-switch aria-label="Wi-Fi"></lustrous-switch>`);
    const t = track(el);
    expect(t.getAttribute("role")).toBe("switch");
    expect(t.getAttribute("aria-checked")).toBe("false");
    expect(t.getAttribute("aria-label")).toBe("Wi-Fi");
    expect(css(t, "width")).toBe("52px");
    expect(css(t, "height")).toBe("32px");
    expect(css(thumb(el), "width")).toBe("16px");

    const small = await fixture<LustrousSwitch>(`<lustrous-switch size="s" aria-label="Compact"></lustrous-switch>`);
    const st = track(small);
    expect(css(st, "width")).toBe("32px");
    expect(css(st, "height")).toBe("20px");
    const after = getComputedStyle(st, "::after");
    expect(after.minWidth).toBe("44px");
    expect(after.minHeight).toBe("44px");
  });

  it("toggles via click and keyboard Space, dispatching lustrous-change { checked }", async () => {
    const el = await fixture<LustrousSwitch>(`<lustrous-switch aria-label="Dark mode"></lustrous-switch>`);
    const onChange = vi.fn();
    el.addEventListener("lustrous-change", (e) => onChange(e.detail.checked));

    track(el).click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
    expect(track(el).getAttribute("aria-checked")).toBe("true");
    expect(onChange).toHaveBeenLastCalledWith(true);
    await expect.poll(() => css(thumb(el), "width")).toBe("24px");

    el.focus();
    await userEvent.keyboard(" ");
    await el.updateComplete;
    expect(el.checked).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("links slotted label and supporting-text via aria-labelledby / aria-describedby and toggles from label", async () => {
    const el = await fixture<LustrousSwitch>(
      `<lustrous-switch supporting-text="Every Monday morning">Weekly digest</lustrous-switch>`,
    );
    const t = track(el);
    const labelId = t.getAttribute("aria-labelledby")!;
    const descId = t.getAttribute("aria-describedby")!;
    expect(el.shadowRoot!.getElementById(labelId)).toBeTruthy();
    expect(el.shadowRoot!.getElementById(descId)?.textContent).toBe("Every Monday morning");

    el.shadowRoot!.querySelector<HTMLElement>("[part=label]")!.click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
  });

  it("renders icon and off-icon thumb glyphs at size m only", async () => {
    const m = await fixture<LustrousSwitch>(
      `<lustrous-switch icon="check" off-icon="close" aria-label="TLS"></lustrous-switch>`,
    );
    expect(thumb(m).querySelector("svg")).toBeTruthy();
    m.checked = true;
    await m.updateComplete;
    expect(thumb(m).querySelector("svg")).toBeTruthy();

    const s = await fixture<LustrousSwitch>(
      `<lustrous-switch size="s" icon="check" off-icon="close" aria-label="TLS small"></lustrous-switch>`,
    );
    expect(thumb(s).querySelector("svg")).toBeNull();
  });

  it("participates in FormData, respects disabled / fieldset disabled, and resets", async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><fieldset><lustrous-switch name="alerts" value="enabled" checked aria-label="Alerts"></lustrous-switch></fieldset></form>`,
    );
    const el = form.querySelector<LustrousSwitch>("lustrous-switch")!;
    const fieldset = form.querySelector("fieldset")!;
    await el.updateComplete;
    expect(new FormData(form).get("alerts")).toBe("enabled");

    track(el).click();
    await el.updateComplete;
    expect(new FormData(form).get("alerts")).toBeNull();

    form.reset();
    await el.updateComplete;
    expect(el.checked).toBe(true);

    fieldset.disabled = true;
    await el.updateComplete;
    track(el).click();
    await el.updateComplete;
    expect(el.checked).toBe(true);
  });

  it("decorative renders an aria-hidden non-interactive span track excluded from form value and validity", async () => {
    const color = async (value: string) =>
      css(await fixture<HTMLElement>(`<div style="background: ${value}"></div>`), "background-color");
    const form = await fixture<HTMLFormElement>(
      `<form><lustrous-switch decorative name="opt" value="yes" required>Ignored label</lustrous-switch></form>`,
    );
    const el = form.querySelector<LustrousSwitch>("lustrous-switch")!;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("button")).toBeNull();
    expect(el.shadowRoot!.querySelector(".row")).toBeNull();
    expect(el.hasAttribute("data-has-label")).toBe(false);
    const spanTrack = el.shadowRoot!.querySelector<HTMLElement>("[part=track]")!;
    expect(spanTrack.tagName).toBe("SPAN");
    expect(spanTrack.getAttribute("aria-hidden")).toBe("true");
    expect(spanTrack.hasAttribute("role")).toBe(false);
    expect(spanTrack.hasAttribute("aria-checked")).toBe(false);
    expect(css(el, "pointer-events")).toBe("none");
    expect(css(spanTrack, "pointer-events")).toBe("none");
    expect(getComputedStyle(spanTrack, "::after").content).toBe("none");
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get("opt")).toBeNull();

    const onChange = vi.fn();
    el.addEventListener("lustrous-change", onChange);
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
    expect(el.checked).toBe(false);
    expect(onChange).not.toHaveBeenCalled();

    el.checked = true;
    await el.updateComplete;
    expect(spanTrack.classList.contains("checked")).toBe(true);
    spanTrack.getAnimations().forEach((a) => a.finish());
    await expect.poll(() => css(spanTrack, "background-color")).toBe(await color("var(--lustrous-color-accent)"));
    expect(new FormData(form).get("opt")).toBeNull();

    el.decorative = false;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("button[role=switch]")).toBeTruthy();
    expect(new FormData(form).get("opt")).toBe("yes");
  });

  it("isolates decorative switches from form.reset() and fieldset disabled and reconciles hasLabel", async () => {
    const labelEl = await fixture<LustrousSwitch>(`<lustrous-switch>Dark mode</lustrous-switch>`);
    await labelEl.updateComplete;
    expect(labelEl.hasAttribute("data-has-label")).toBe(true);
    labelEl.decorative = true;
    await labelEl.updateComplete;
    expect(labelEl.hasAttribute("data-has-label")).toBe(false);
    labelEl.textContent = "";
    labelEl.decorative = false;
    await labelEl.updateComplete;
    expect(labelEl.hasAttribute("data-has-label")).toBe(false);
    expect(labelEl.shadowRoot!.querySelector<HTMLElement>("[part=label]")!.hidden).toBe(true);
    expect(track(labelEl).hasAttribute("aria-labelledby")).toBe(false);
    expect(css(labelEl, "display")).toBe("inline-flex");

    const form = await fixture<HTMLFormElement>(`
      <form>
        <lustrous-switch id="sw" name="opt" value="v1" required>Option</lustrous-switch>
        <fieldset disabled>
          <lustrous-switch id="fs" decorative>Fieldset option</lustrous-switch>
        </fieldset>
      </form>
    `);
    const sw = form.querySelector<LustrousSwitch>("#sw")!;
    const fs = form.querySelector<LustrousSwitch>("#fs")!;
    await Promise.all([sw.updateComplete, fs.updateComplete]);

    expect(form.checkValidity()).toBe(false);
    expect(new FormData(form).get("opt")).toBeNull();
    sw.checked = true;
    await sw.updateComplete;
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get("opt")).toBe("v1");

    sw.decorative = true;
    sw.value = "v2";
    await sw.updateComplete;
    expect(new FormData(form).get("opt")).toBeNull();

    form.reset();
    await sw.updateComplete;
    expect(sw.checked).toBe(true);

    sw.decorative = false;
    await sw.updateComplete;
    expect(new FormData(form).get("opt")).toBe("v2");
    form.reset();
    await sw.updateComplete;
    expect(sw.checked).toBe(false);
    expect(form.checkValidity()).toBe(false);
    expect(new FormData(form).get("opt")).toBeNull();

    expect(fs.hasAttribute("data-disabled")).toBe(false);
    expect(fs.shadowRoot!.querySelector("[part=track]")!.classList.contains("disabled")).toBe(false);
    fs.decorative = false;
    await fs.updateComplete;
    expect(fs.hasAttribute("data-disabled")).toBe(true);
    expect(track(fs).disabled).toBe(true);
    expect(track(fs).classList.contains("disabled")).toBe(true);
  });

  it("reads --lustrous-focus-ring-width and --lustrous-focus-ring-offset for the track ::before focus ring", async () => {
    const el = await fixture<LustrousSwitch>(`<lustrous-switch aria-label="Focus ring"></lustrous-switch>`);
    const t = track(el);
    expect(getComputedStyle(t, "::before").top).toBe("-6.5px");
    expect(getComputedStyle(t, "::before").left).toBe("-6.5px");

    el.style.setProperty("--lustrous-focus-ring-width", "3px");
    el.style.setProperty("--lustrous-focus-ring-offset", "2px");
    expect(getComputedStyle(t, "::before").borderTopWidth).toBe("3px");
    expect(getComputedStyle(t, "::before").top).toBe("-7px");
    expect(getComputedStyle(t, "::before").left).toBe("-7px");

    el.style.setProperty("--lustrous-focus-ring-width", "2px");
    el.style.setProperty("--lustrous-focus-ring-offset", "1px");
    expect(getComputedStyle(t, "::before").borderTopWidth).toBe("2px");
    expect(getComputedStyle(t, "::before").top).toBe("-5px");
    expect(getComputedStyle(t, "::before").left).toBe("-5px");
  });

  it("includes .track.disabled.checked forced-colors rules with GrayText border and Canvas background", async () => {
    const el = await fixture<LustrousSwitch>(`<lustrous-switch decorative checked disabled></lustrous-switch>`);
    const forcedRules = el.shadowRoot!.adoptedStyleSheets
      .flatMap((s) => [...s.cssRules])
      .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.conditionText.toLowerCase().includes("forced-colors: active"))
      .flatMap((m) => [...m.cssRules])
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
    const matchesDisabledChecked = (r: CSSStyleRule) =>
      r.selectorText.split(",").some((sel) => sel.trim() === ".track.disabled.checked");
    const borderRule = forcedRules.filter((r) => matchesDisabledChecked(r) && r.style.borderColor.toLowerCase() === "graytext");
    const bgRules = forcedRules.filter((r) => matchesDisabledChecked(r) && r.style.backgroundColor !== "");
    expect(borderRule.length).toBeGreaterThan(0);
    expect(bgRules.at(-1)?.style.backgroundColor.toLowerCase()).toBe("canvas");
  });

  it("sets aria-required, uses switch-specific validation message, clears validity when disabled, and renders error alert", async () => {
    const form = await fixture<HTMLFormElement>(`
      <form>
        <fieldset>
          <lustrous-switch name="mfa" required error="Enable two-factor authentication">Two-factor auth</lustrous-switch>
        </fieldset>
      </form>
    `);
    const sw = form.querySelector<LustrousSwitch>("lustrous-switch")!;
    const fieldset = form.querySelector("fieldset")!;
    await sw.updateComplete;

    const btn = track(sw);
    expect(btn.getAttribute("aria-required")).toBe("true");
    expect(btn.getAttribute("aria-invalid")).toBe("true");

    const errorEl = sw.shadowRoot!.querySelector<HTMLElement>(".error-text")!;
    expect(errorEl.getAttribute("role")).toBe("alert");
    expect(errorEl.textContent).toBe("Enable two-factor authentication");
    expect(btn.getAttribute("aria-describedby")).toBe(errorEl.id);

    expect(form.checkValidity()).toBe(false);
    expect(sw.validationMessage.toLowerCase()).toContain("switch");
    expect(sw.validationMessage.toLowerCase()).not.toContain("box");

    sw.disabled = true;
    await sw.updateComplete;
    expect(sw.validity?.valid).toBe(true);
    expect(form.checkValidity()).toBe(true);

    sw.disabled = false;
    await sw.updateComplete;
    expect(sw.validity?.valueMissing).toBe(true);

    fieldset.disabled = true;
    await sw.updateComplete;
    expect(sw.validity?.valid).toBe(true);
    expect(form.checkValidity()).toBe(true);
  });
});
