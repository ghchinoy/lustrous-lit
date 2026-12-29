import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import "../lustrous-icon-button/lustrous-icon-button.js";
import type { LustrousTextInput } from "./lustrous-text-input.js";
import "./lustrous-text-input.js";

const $ = (el: LustrousTextInput, selector: string) => el.shadowRoot!.querySelector<HTMLElement>(selector)!;
const input = (el: LustrousTextInput) => $(el, "input") as HTMLInputElement;
const field = (el: LustrousTextInput) => $(el, "[part=field]");
const tokenColor = async (expr: string) => css(await fixture<HTMLElement>(`<div style="color: ${expr}"></div>`), "color");

describe("lustrous-text-input", () => {
  it("renders a 44px m frame (36px at s), 10px default radius, outline resting border, and 2px primary focus border", async () => {
    const el = await fixture<LustrousTextInput>(`<lustrous-text-input label="Email"></lustrous-text-input>`);
    expect(css(field(el), "height")).toBe("44px");
    expect(css(field(el), "border-top-left-radius")).toBe("10px");
    expect(css(field(el), "border-top-color")).toBe(await tokenColor("var(--lustrous-color-outline)"));

    const label = $(el, "label") as HTMLLabelElement;
    expect(label.control).toBe(input(el));

    input(el).dispatchEvent(new FocusEvent("focus"));
    await el.updateComplete;
    const primary = await tokenColor("var(--lustrous-color-primary)");
    await expect.poll(() => css(field(el), "border-top-color")).toBe(primary);
    expect(css(field(el), "outline-width")).toBe("2px");
    expect(css(field(el), "outline-color")).toBe(primary);

    const small = await fixture<LustrousTextInput>(`<lustrous-text-input size="s" label="Compact"></lustrous-text-input>`);
    expect(css(field(small), "height")).toBe("36px");
  });

  it("hides header when unlabelled and forwards aria-label, caption, and border-radius", async () => {
    const unlabelled = await fixture<LustrousTextInput>(
      `<lustrous-text-input aria-label="Search" placeholder="Search…" border-radius="full"></lustrous-text-input>`,
    );
    expect($(unlabelled, "[part=header]").hidden).toBe(true);
    expect(input(unlabelled).getAttribute("aria-label")).toBe("Search");
    expect(css(field(unlabelled), "border-top-left-radius")).toBe("9999px");

    const slottedCaption = await fixture<LustrousTextInput>(
      `<lustrous-text-input label="API key"><span slot="caption">Optional</span></lustrous-text-input>`,
    );
    await slottedCaption.updateComplete;
    expect($(slottedCaption, "[part=caption]").hidden).toBe(false);
  });

  it("supports supporting-text, error alert, character-count, and validation-state with xs spinner", async () => {
    const el = await fixture<LustrousTextInput>(
      `<lustrous-text-input label="Bio" supporting-text="Public profile" character-count maxlength="12" value="hello"></lustrous-text-input>`,
    );
    expect($(el, ".message").textContent).toBe("Public profile");
    expect(input(el).getAttribute("aria-describedby")).toBe(`${$(el, ".message").id} ${$(el, "[part=counter]").id}`);
    expect($(el, "[part=counter]").textContent).toBe("5/12");

    el.validationState = "validating";
    await el.updateComplete;
    expect(input(el).getAttribute("aria-busy")).toBe("true");
    const spinner = el.shadowRoot!.querySelector("lustrous-spinner");
    expect(spinner).toBeTruthy();
    expect(spinner!.getAttribute("size")).toBe("xs");

    el.validationState = "success";
    await el.updateComplete;
    expect(input(el).hasAttribute("aria-busy")).toBe(false);
    expect($(el, "[part=trailing]").classList.contains("success")).toBe(true);

    el.error = "Too short";
    await el.updateComplete;
    expect($(el, ".message").getAttribute("role")).toBe("alert");
    expect(input(el).getAttribute("aria-invalid")).toBe("true");
  });

  it("supports leading/trailing icons, slots, affixes, and overflow scrim fade", async () => {
    const el = await fixture<LustrousTextInput>(
      `<lustrous-text-input label="Budget" leading-icon="attachMoney" leading-text="$" trailing-text="USD"><lustrous-icon-button slot="trailing" icon="close" size="s" aria-label="Clear"></lustrous-icon-button></lustrous-text-input>`,
    );
    await el.updateComplete;
    expect($(el, "[part=leading]").hidden).toBe(false);
    expect($(el, ".affix.leading-text").textContent).toBe("$");
    expect($(el, ".affix.trailing-text").textContent).toBe("USD");
    expect($(el, ".trailing.action").hidden).toBe(false);

    const long = await fixture<LustrousTextInput>(
      `<lustrous-text-input aria-label="Long" style="width: 180px" value="${"overflowing segment ".repeat(6)}"></lustrous-text-input>`,
    );
    await long.updateComplete;
    await expect.poll(() => input(long).classList.contains("scrim-x-end")).toBe(true);
  });

  it("participates in FormData, constraint validation, formResetCallback, and formDisabledCallback", async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><fieldset><lustrous-text-input name="email" type="email" label="Email" value="ada@example.com" required minlength="5"></lustrous-text-input></fieldset></form>`,
    );
    const el = form.querySelector<LustrousTextInput>("lustrous-text-input")!;
    const fieldset = form.querySelector("fieldset")!;
    await el.updateComplete;

    expect(new FormData(form).get("email")).toBe("ada@example.com");
    expect(form.checkValidity()).toBe(true);

    el.value = "bad";
    await el.updateComplete;
    expect(form.checkValidity()).toBe(false);
    expect(el.validity?.typeMismatch).toBe(true);

    el.value = "";
    await el.updateComplete;
    expect(el.validity?.valueMissing).toBe(true);

    form.reset();
    await el.updateComplete;
    expect(el.value).toBe("ada@example.com");

    el.focus();
    const onInput = vi.fn();
    el.addEventListener("input", onInput);
    await userEvent.keyboard("!");
    expect(onInput).toHaveBeenCalled();

    fieldset.disabled = true;
    await el.updateComplete;
    expect(input(el).disabled).toBe(true);
  });

  it("inherits direction when empty in RTL contexts, uses dir='auto' when non-empty, and respects explicit host dir", async () => {
    const wrap = await fixture<HTMLElement>(
      `<div dir="rtl"><lustrous-text-input label="Name" placeholder="الاسم"></lustrous-text-input></div>`,
    );
    const el = wrap.querySelector<LustrousTextInput>("lustrous-text-input")!;
    await el.updateComplete;
    expect(input(el).hasAttribute("dir")).toBe(false);
    expect(css(input(el), "direction")).toBe("rtl");

    el.value = "Ada";
    await el.updateComplete;
    expect(input(el).getAttribute("dir")).toBe("auto");

    el.value = "";
    await el.updateComplete;
    expect(input(el).hasAttribute("dir")).toBe(false);

    el.setAttribute("dir", "ltr");
    await el.updateComplete;
    expect(input(el).getAttribute("dir")).toBe("ltr");
    el.value = "مرحبا";
    await el.updateComplete;
    expect(input(el).getAttribute("dir")).toBe("ltr");
  });

  it("shows a 2px inset focus outline on focused readonly inputs while preserving dimmed fill and forced-colors Highlight", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <button id="before" type="button">Before</button>
        <lustrous-text-input id="ro" label="Token" value="abc-123" readonly></lustrous-text-input>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const el = wrap.querySelector<LustrousTextInput>("#ro")!;
    await el.updateComplete;

    const expectedOutline = await tokenColor("var(--lustrous-focus-ring-color)");
    const expectedBg = await tokenColor("var(--lustrous-color-surface-dim)");

    before.focus();
    await userEvent.tab();
    await el.updateComplete;

    expect(el.shadowRoot!.activeElement).toBe(input(el));
    expect(css(field(el), "outline-style")).toBe("solid");
    expect(css(field(el), "outline-width")).toBe("2px");
    expect(css(field(el), "outline-offset")).toBe("-2px");
    expect(css(field(el), "outline-color")).toBe(expectedOutline);
    expect(css(field(el), "background-color")).toBe(expectedBg);

    const forcedRules = el.shadowRoot!.adoptedStyleSheets
      .flatMap((sheet) => [...sheet.cssRules])
      .filter(
        (r): r is CSSMediaRule =>
          r instanceof CSSMediaRule &&
          (r.conditionText ?? r.media.mediaText).toLowerCase().includes("forced-colors: active"),
      )
      .flatMap((m) => [...m.cssRules])
      .filter((r): r is CSSStyleRule => r instanceof CSSStyleRule);
    const forcedReadonlyFocus = forcedRules.find((r) =>
      r.selectorText.toLowerCase().includes(".focused.readonly:not(.disabled) .field"),
    );
    expect(forcedReadonlyFocus).toBeTruthy();
    expect(forcedReadonlyFocus!.style.outlineColor.toLowerCase()).toBe("highlight");
  });

  it("runs updateOverflow() once per keystroke", async () => {
    const el = await fixture<LustrousTextInput>(`<lustrous-text-input label="Title"></lustrous-text-input>`);
    el.focus();
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))));

    const updateOverflowSpy = vi.spyOn(el as unknown as { updateOverflow: () => void }, "updateOverflow");
    await userEvent.keyboard("a");
    await el.updateComplete;

    expect(el.value).toBe("a");
    expect(updateOverflowSpy).toHaveBeenCalledTimes(1);

    updateOverflowSpy.mockClear();
    await userEvent.keyboard("b");
    await el.updateComplete;

    expect(el.value).toBe("ab");
    expect(updateOverflowSpy).toHaveBeenCalledTimes(1);
  });

  it("binds leading-text, trailing-text, caption, message, counter, and mirrored host description in order and announces counter updates", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-text-input
          label="Budget"
          leading-text="$"
          trailing-text="USD"
          caption="Monthly cap"
          supporting-text="Rounded to whole dollars"
          character-count
          maxlength="10"
          value="1234"
          aria-describedby="ext-budget"
        ></lustrous-text-input>
        <span id="ext-budget">Applies next billing cycle</span>
      </div>
    `);
    const el = wrap.querySelector<LustrousTextInput>("lustrous-text-input")!;
    await el.updateComplete;
    await el.updateComplete;

    const leadingId = $(el, ".affix.leading-text").id;
    const trailingId = $(el, ".affix.trailing-text").id;
    const captionId = $(el, "[part=caption]").id;
    const msgId = $(el, ".message").id;
    const counterId = $(el, "[part=counter]").id;
    const ids = (input(el).getAttribute("aria-describedby") ?? "").split(/\s+/);
    expect(ids.slice(0, 5)).toEqual([leadingId, trailingId, captionId, msgId, counterId]);
    expect(ids.length).toBe(6);
    expect(el.shadowRoot!.getElementById(ids[5]!)?.textContent).toBe("Applies next billing cycle");

    const status = el.shadowRoot!.querySelector<HTMLElement>('[role="status"]')!;
    expect(status).toBeTruthy();
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("");

    // Crossing 80% threshold announces immediately without waiting for debounce
    el.value = "12345678";
    await el.updateComplete;
    expect(status.textContent).toBe("8 of 10 characters, 2 remaining");

    // Reaching 100% announces limit reached immediately
    el.value = "1234567890";
    await el.updateComplete;
    expect(status.textContent).toBe("10 of 10 characters, limit reached");

    // Exceeding limit announces over limit immediately
    el.value = "12345678901";
    await el.updateComplete;
    expect(status.textContent).toBe("11 of 10 characters, 1 over limit");
  });

  it("forwards spellcheck, autocorrect, and autocapitalize attributes and properties while preserving defaults when omitted", async () => {
    const el = await fixture<LustrousTextInput>(`<lustrous-text-input label="Elvish gloss"></lustrous-text-input>`);
    expect(input(el).hasAttribute("spellcheck")).toBe(false);
    expect(input(el).hasAttribute("autocorrect")).toBe(false);
    expect(input(el).hasAttribute("autocapitalize")).toBe(false);

    // Declarative HTML attributes
    el.setAttribute("spellcheck", "false");
    el.setAttribute("autocorrect", "off");
    el.setAttribute("autocapitalize", "none");
    await el.updateComplete;
    expect(input(el).getAttribute("spellcheck")).toBe("false");
    expect(input(el).getAttribute("autocorrect")).toBe("off");
    expect(input(el).getAttribute("autocapitalize")).toBe("none");
    expect(el.spellcheck).toBe(false);
    expect(el.autocorrect).toBe(false);
    expect(el.autocapitalize).toBe("none");

    // Removing attributes restores omitted native defaults
    el.removeAttribute("spellcheck");
    el.removeAttribute("autocorrect");
    el.removeAttribute("autocapitalize");
    await el.updateComplete;
    expect(input(el).hasAttribute("spellcheck")).toBe(false);
    expect(input(el).hasAttribute("autocorrect")).toBe(false);
    expect(input(el).hasAttribute("autocapitalize")).toBe(false);

    // IDL property bindings
    el.spellcheck = false;
    el.autocorrect = false;
    el.autocapitalize = "words";
    await el.updateComplete;
    expect(input(el).getAttribute("spellcheck")).toBe("false");
    expect(input(el).getAttribute("autocorrect")).toBe("off");
    expect(input(el).getAttribute("autocapitalize")).toBe("words");

    el.spellcheck = true;
    el.autocorrect = true;
    el.autocapitalize = "";
    await el.updateComplete;
    expect(input(el).getAttribute("spellcheck")).toBe("true");
    expect(input(el).getAttribute("autocorrect")).toBe("on");
    expect(input(el).hasAttribute("autocapitalize")).toBe(false);
  });
});
