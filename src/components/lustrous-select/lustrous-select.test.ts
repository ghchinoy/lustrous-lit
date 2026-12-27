import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousSelect, LustrousSelectOption } from "./lustrous-select.js";
import "./lustrous-select.js";

const combobox = (el: LustrousSelect) => el.shadowRoot!.querySelector<HTMLButtonElement>("[role=combobox]")!;
const listbox = (el: LustrousSelect) => el.shadowRoot!.querySelector<HTMLElement>("[role=listbox]")!;
const options = (el: LustrousSelect) => [...el.shadowRoot!.querySelectorAll<HTMLElement>("[role=option]")];

const SAMPLE_OPTIONS: readonly LustrousSelectOption[] = [
  { value: "alpha", label: "Alpha", icon: "bolt", group: "Primary" },
  { value: "bravo", label: "Bravo", description: "Secondary tier", group: "Primary" },
  { value: "charlie", label: "Charlie", disabled: true, group: "Secondary" },
  { value: "delta", label: "Delta", group: "Secondary" },
];

describe("lustrous-select", () => {
  it("renders a 44px combobox frame (36px at s) with ARIA linkage and parses light-DOM <option> children", async () => {
    const el = await fixture<LustrousSelect>(`
      <lustrous-select label="Tier" style="width: 260px">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
        <option value="team">Team</option>
      </lustrous-select>
    `);
    const btn = combobox(el);
    expect(css(btn, "height")).toBe("44px");
    expect(btn.getAttribute("aria-haspopup")).toBe("listbox");
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(btn.getAttribute("aria-controls")).toBe(listbox(el).id);
    expect(options(el)).toHaveLength(0);

    btn.click();
    await el.updateComplete;
    expect(options(el)).toHaveLength(3);
    btn.click();
    await el.updateComplete;
    expect(options(el)).toHaveLength(0);

    const small = await fixture<LustrousSelect>(`<lustrous-select size="s" aria-label="Compact"></lustrous-select>`);
    expect(css(combobox(small), "height")).toBe("36px");
    expect(combobox(small).getAttribute("aria-label")).toBe("Compact");
  });

  it("opens in top layer matching trigger min-width, navigates via keyboard + typeahead, selects, and closes on Escape", async () => {
    const el = await fixture<LustrousSelect>(`<lustrous-select label="Cluster" style="width: 280px"></lustrous-select>`);
    el.options = SAMPLE_OPTIONS;
    await el.updateComplete;

    const onChange = vi.fn();
    const onNativeChange = vi.fn();
    const onInput = vi.fn();
    el.addEventListener("lustrous-change", (e) => onChange(e.detail.value));
    el.addEventListener("change", onNativeChange);
    el.addEventListener("input", onInput);

    // Open with click
    combobox(el).click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(combobox(el).getAttribute("aria-expanded")).toBe("true");
    expect(el.style.getPropertyValue("--_lustrous-select-min-width")).toBe("280px");

    // Escape closes and returns focus to combobox
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(combobox(el));

    // Reopen with ArrowDown, skip disabled "charlie" on navigation, test Home/End and typeahead
    await userEvent.keyboard("{ArrowDown}");
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Typeahead "d" jumps to Delta
    await userEvent.keyboard("d");
    await el.updateComplete;
    await userEvent.keyboard("{Enter}");
    await el.updateComplete;

    expect(el.open).toBe(false);
    expect(el.value).toBe("delta");
    expect(onChange).toHaveBeenCalledWith("delta");
    expect(onNativeChange).toHaveBeenCalledTimes(1);
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot!.activeElement).toBe(combobox(el));
    expect(options(el)).toHaveLength(0);

    // Reopen and verify selected option shows check icon
    combobox(el).click();
    await el.updateComplete;
    const deltaOpt = options(el)[3]!;
    expect(deltaOpt.getAttribute("aria-selected")).toBe("true");
    expect(deltaOpt.querySelector(".opt-check svg")).toBeTruthy();
  });

  it("participates in FormData, required validity, formResetCallback, and formDisabledCallback", async () => {
    const form = await fixture<HTMLFormElement>(`
      <form>
        <fieldset>
          <lustrous-select name="region" label="Region" required>
            <option value="us">US</option>
            <option value="eu">EU</option>
          </lustrous-select>
        </fieldset>
      </form>
    `);
    const el = form.querySelector<LustrousSelect>("lustrous-select")!;
    const fieldset = form.querySelector("fieldset")!;
    await el.updateComplete;

    expect(new FormData(form).get("region")).toBeNull();
    expect(form.checkValidity()).toBe(false);
    expect(el.validity?.valueMissing).toBe(true);

    el.open = true;
    await el.updateComplete;
    options(el)[1]!.click();
    await el.updateComplete;

    expect(el.value).toBe("eu");
    expect(new FormData(form).get("region")).toBe("eu");
    expect(form.checkValidity()).toBe(true);

    form.reset();
    await el.updateComplete;
    expect(el.value).toBe("");
    expect(form.checkValidity()).toBe(false);

    fieldset.disabled = true;
    await el.updateComplete;
    expect(combobox(el).disabled).toBe(true);
  });

  it("binds caption, supporting text, and mirrored host description into aria-describedby", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-select
          label="Region"
          caption="Recommended"
          supporting-text="Controls data residency"
          aria-describedby="ext-region"
        >
          <option value="us">US</option>
        </lustrous-select>
        <p id="ext-region">Can be changed later</p>
      </div>
    `);
    const el = wrap.querySelector<LustrousSelect>("lustrous-select")!;
    await el.updateComplete;
    await el.updateComplete;

    const captionId = el.shadowRoot!.querySelector<HTMLElement>("[part=caption]")!.id;
    const msgId = el.shadowRoot!.querySelector<HTMLElement>(".message")!.id;
    const ids = (combobox(el).getAttribute("aria-describedby") ?? "").split(/\s+/);
    expect(ids.slice(0, 2)).toEqual([captionId, msgId]);
    expect(ids.length).toBe(3);
    expect(el.shadowRoot!.getElementById(ids[2]!)?.textContent).toBe("Can be changed later");
  });

  it("keeps focus on #combobox and synchronizes aria-activedescendant on keyboard, typeahead, and pointer hover", async () => {
    const el = await fixture<LustrousSelect>(`<lustrous-select label="Cluster"></lustrous-select>`);
    el.options = SAMPLE_OPTIONS;
    await el.updateComplete;

    const btn = combobox(el);
    expect(btn.hasAttribute("aria-activedescendant")).toBe(false);

    // Every option row uses tabindex="-1"
    for (const opt of options(el)) {
      expect(opt.getAttribute("tabindex")).toBe("-1");
    }

    // Open with click: #combobox keeps focus and aria-activedescendant points to first enabled option
    btn.click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(el.shadowRoot!.activeElement).toBe(btn);
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[0]!.id);
    expect(options(el)[0]!.classList.contains("active")).toBe(true);

    // ArrowDown moves active descendant to Bravo while focus stays on #combobox
    await userEvent.keyboard("{ArrowDown}");
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).toBe(btn);
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[1]!.id);
    expect(options(el)[1]!.classList.contains("active")).toBe(true);

    // ArrowDown skips disabled Charlie -> Delta
    await userEvent.keyboard("{ArrowDown}");
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).toBe(btn);
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[3]!.id);

    // Typeahead "a" jumps to Alpha while focus stays on #combobox
    await userEvent.keyboard("a");
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).toBe(btn);
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[0]!.id);

    // Pointer hover updates activeIndex and aria-activedescendant without moving DOM focus
    options(el)[1]!.dispatchEvent(new PointerEvent("pointerenter", { bubbles: false }));
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).toBe(btn);
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[1]!.id);
    expect(options(el)[1]!.classList.contains("active")).toBe(true);

    // Pointer hover over disabled option does not change active descendant
    options(el)[2]!.dispatchEvent(new PointerEvent("pointerenter", { bubbles: false }));
    await el.updateComplete;
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[1]!.id);

    // mousedown on an option is prevented so #combobox is not blurred
    const mousedown = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    options(el)[1]!.dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);
    expect(el.shadowRoot!.activeElement).toBe(btn);

    // Closing clears aria-activedescendant
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(btn.hasAttribute("aria-activedescendant")).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(btn);
  });

  it("clears aria-activedescendant when options are empty or all disabled", async () => {
    const empty = await fixture<LustrousSelect>(`<lustrous-select label="Empty"></lustrous-select>`);
    empty.open = true;
    await empty.updateComplete;
    expect(combobox(empty).hasAttribute("aria-activedescendant")).toBe(false);

    const allDisabled = await fixture<LustrousSelect>(`<lustrous-select label="Disabled opts"></lustrous-select>`);
    allDisabled.options = [
      { value: "a", label: "A", disabled: true },
      { value: "b", label: "B", disabled: true },
    ];
    allDisabled.open = true;
    await allDisabled.updateComplete;
    expect(combobox(allDisabled).hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("composes accessible names accurately for labelled, host aria-label, and unlabelled selects", async () => {
    // 1. Labelled select references both label and value spans via aria-labelledby
    const labelled = await fixture<LustrousSelect>(`
      <lustrous-select label="Tier">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </lustrous-select>
    `);
    const labelEl = labelled.shadowRoot!.querySelector<HTMLLabelElement>("label[part=label]")!;
    const valueEl = labelled.shadowRoot!.querySelector<HTMLElement>("[part=value]")!;
    const labelledBtn = combobox(labelled);
    expect(valueEl.id).toBeTruthy();
    expect(labelledBtn.getAttribute("aria-labelledby")).toBe(`${labelEl.id} ${valueEl.id}`);
    expect(labelledBtn.hasAttribute("aria-label")).toBe(false);
    expect(listbox(labelled).getAttribute("aria-labelledby")).toBe(labelEl.id);

    labelled.value = "pro";
    await labelled.updateComplete;
    expect(valueEl.textContent?.trim()).toBe("Pro");
    expect(labelledBtn.getAttribute("aria-labelledby")).toBe(`${labelEl.id} ${valueEl.id}`);

    // 2. Host aria-label select exposes host aria-label before selection and composes selected value after selection
    const ariaLabelled = await fixture<LustrousSelect>(`
      <lustrous-select aria-label="Plan">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </lustrous-select>
    `);
    const ariaBtn = combobox(ariaLabelled);
    expect(ariaBtn.hasAttribute("aria-labelledby")).toBe(false);
    expect(ariaBtn.getAttribute("aria-label")).toBe("Plan");
    expect(listbox(ariaLabelled).getAttribute("aria-label")).toBe("Plan");

    ariaLabelled.value = "pro";
    await ariaLabelled.updateComplete;
    expect(ariaBtn.getAttribute("aria-label")).toBe("Plan, Pro");

    // 3. Unlabelled select omits aria-label and aria-labelledby on #combobox so visible text is the accessible name
    const unlabelled = await fixture<LustrousSelect>(`
      <lustrous-select placeholder="Choose tier">
        <option value="free">Free</option>
        <option value="pro">Pro</option>
      </lustrous-select>
    `);
    const unlabelledBtn = combobox(unlabelled);
    expect(unlabelledBtn.hasAttribute("aria-label")).toBe(false);
    expect(unlabelledBtn.hasAttribute("aria-labelledby")).toBe(false);
    expect(unlabelledBtn.textContent?.trim()).toBe("Choose tier");
    expect(listbox(unlabelled).getAttribute("aria-label")).toBe("Choose tier");

    unlabelled.value = "free";
    await unlabelled.updateComplete;
    expect(unlabelledBtn.hasAttribute("aria-label")).toBe(false);
    expect(unlabelledBtn.hasAttribute("aria-labelledby")).toBe(false);
    expect(unlabelledBtn.textContent?.trim()).toBe("Free");
  });

  it("closes on Shift+Tab and Tab while open and moves focus to adjacent controls", async () => {
    const container = await fixture<HTMLDivElement>(`
      <div>
        <button id="prev">Before</button>
        <lustrous-select label="Region">
          <option value="us">US</option>
          <option value="eu">EU</option>
        </lustrous-select>
        <button id="next">After</button>
      </div>
    `);
    const prev = container.querySelector<HTMLButtonElement>("#prev")!;
    const select = container.querySelector<LustrousSelect>("lustrous-select")!;
    const next = container.querySelector<HTMLButtonElement>("#next")!;
    await select.updateComplete;

    // Open and press Shift+Tab -> focus moves to preceding button
    combobox(select).focus();
    await userEvent.keyboard("{ArrowDown}");
    await select.updateComplete;
    expect(select.open).toBe(true);
    expect(select.shadowRoot!.activeElement).toBe(combobox(select));

    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await select.updateComplete;
    expect(select.open).toBe(false);
    expect(document.activeElement).toBe(prev);

    // Reopen and press Tab -> focus moves to following button
    combobox(select).focus();
    await userEvent.keyboard("{ArrowDown}");
    await select.updateComplete;
    expect(select.open).toBe(true);

    await userEvent.keyboard("{Tab}");
    await select.updateComplete;
    expect(select.open).toBe(false);
    expect(document.activeElement).toBe(next);
  });

  it("supports autocomplete via a visually hidden native select and syncs autofilled values", async () => {
    const form = await fixture<HTMLFormElement>(`
      <form>
        <lustrous-select name="country" label="Country" autocomplete="country">
          <option value="US">United States</option>
          <option value="CA">Canada</option>
          <option value="GB">United Kingdom</option>
        </lustrous-select>
      </form>
    `);
    const el = form.querySelector<LustrousSelect>("lustrous-select")!;
    await el.updateComplete;

    const nativeSelect = el.shadowRoot!.querySelector<HTMLSelectElement>("select.autofill-select")!;
    expect(nativeSelect).toBeTruthy();
    expect(nativeSelect.getAttribute("tabindex")).toBe("-1");
    expect(nativeSelect.getAttribute("aria-hidden")).toBe("true");
    expect(nativeSelect.getAttribute("autocomplete")).toBe("country");
    expect([...nativeSelect.options].map((o) => o.value)).toEqual(["", "US", "CA", "GB"]);

    const onChange = vi.fn();
    const onNativeChange = vi.fn();
    const onInput = vi.fn();
    el.addEventListener("lustrous-change", (e) => onChange(e.detail.value));
    el.addEventListener("change", onNativeChange);
    el.addEventListener("input", onInput);

    // Simulate browser autofill updating the hidden native select
    nativeSelect.value = "CA";
    nativeSelect.dispatchEvent(new Event("change", { bubbles: true }));
    await el.updateComplete;

    expect(el.value).toBe("CA");
    expect(onChange).toHaveBeenCalledWith("CA");
    expect(onNativeChange).toHaveBeenCalledTimes(1);
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(new FormData(form).getAll("country")).toEqual(["CA"]);
  });

  it("updates active option highlight imperatively on keyboard and pointerenter without invoking render()", async () => {
    const el = await fixture<LustrousSelect>(`<lustrous-select label="Cluster"></lustrous-select>`);
    el.options = SAMPLE_OPTIONS;
    await el.updateComplete;

    const btn = combobox(el);
    btn.click();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[0]!.id);

    const renderSpy = vi.spyOn(el as unknown as { render: () => unknown }, "render");
    try {
      await userEvent.keyboard("{ArrowDown}");
      expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[1]!.id);
      expect(options(el)[1]!.classList.contains("active")).toBe(true);
      expect(options(el)[0]!.classList.contains("active")).toBe(false);

      await userEvent.keyboard("{End}");
      expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[3]!.id);

      await userEvent.keyboard("{Home}");
      expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[0]!.id);

      options(el)[1]!.dispatchEvent(new PointerEvent("pointerenter", { bubbles: false }));
      expect(btn.getAttribute("aria-activedescendant")).toBe(options(el)[1]!.id);

      await el.updateComplete;
      expect(renderSpy).not.toHaveBeenCalled();
    } finally {
      renderSpy.mockRestore();
    }
  });
});
