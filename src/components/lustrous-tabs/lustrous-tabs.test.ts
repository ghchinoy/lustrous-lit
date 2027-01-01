import { beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import "../lustrous-select/lustrous-select.js";
import type { LustrousSelect } from "../lustrous-select/lustrous-select.js";
import "../lustrous-switch/lustrous-switch.js";
import type { LustrousSwitch } from "../lustrous-switch/lustrous-switch.js";
import "./lustrous-tabs.js";
import type { LustrousTabs } from "./lustrous-tabs.js";

async function make(panels = true) {
  const el = await fixture<LustrousTabs>(
    `<lustrous-tabs label="Sections">${panels ? `<p slot="general">General panel</p><p slot="privacy">Privacy panel</p><p slot="billing">Billing panel</p>` : ""}</lustrous-tabs>`,
  );
  el.tabs = [
    { value: "general", label: "General" },
    { value: "privacy", label: "Privacy", disabled: true },
    { value: "billing", label: "Billing" },
  ];
  await el.updateComplete;
  return el;
}

const tabs = (el: LustrousTabs) => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>("[role=tab]")];
const panel = (el: LustrousTabs) => el.shadowRoot!.querySelector<HTMLElement>("[role=tabpanel]");

describe("lustrous-tabs", () => {
  beforeEach(() => setViewport(1200, 800));

  it("renders a labelled tablist selecting the first enabled tab and linking its tabpanel", async () => {
    const el = await make();
    expect(el.shadowRoot!.querySelector("[role=tablist]")!.getAttribute("aria-label")).toBe("Sections");
    expect(tabs(el).map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(tabs(el).map((t) => t.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs(el)[1].getAttribute("aria-disabled")).toBe("true");
    const p = panel(el)!;
    expect(p.getAttribute("aria-labelledby")).toBe(tabs(el)[0].id);
    expect(p.querySelector("slot")!.assignedElements()[0].textContent).toBe("General panel");
    expect(css(tabs(el)[0], "height")).toBe("36px");
  });

  it("navigates with arrow/Home/End keys, focusing disabled tabs without selecting them, and emits lustrous-change", async () => {
    const el = await make();
    const onChange = vi.fn();
    el.addEventListener("lustrous-change", (e) => onChange(e.detail.value));
    tabs(el)[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(el.shadowRoot!.activeElement).toBe(tabs(el)[1]);
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.keyboard("{ArrowRight}");
    await el.updateComplete;
    expect(onChange).toHaveBeenCalledWith("billing");
    expect(el.value).toBe("billing");
    expect(panel(el)!.querySelector("slot")!.assignedElements()[0].textContent).toBe("Billing panel");

    await userEvent.keyboard("{Home}");
    await el.updateComplete;
    expect(el.value).toBe("general");
  });

  it("supports standalone tab bar mode without panels and underline variant", async () => {
    const el = await make(false);
    el.variant = "underline";
    await el.updateComplete;
    expect(panel(el)).toBeNull();
    expect(tabs(el)[0].hasAttribute("aria-controls")).toBe(false);
    expect(css(tabs(el)[0], "height")).toBe("40px");

    tabs(el)[2].click();
    await el.updateComplete;
    expect(el.value).toBe("billing");

    tabs(el)[1].click();
    await el.updateComplete;
    expect(el.value).toBe("billing");
  });

  it("pads the tab list with space-s bleed and enforces 48px min-width and 44px mobile min-height", async () => {
    await setViewport(1200, 800);
    try {
      const el = await fixture<LustrousTabs>(`<lustrous-tabs label="Short tabs"></lustrous-tabs>`);
      el.tabs = [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ];
      await el.updateComplete;
      const list = el.shadowRoot!.querySelector<HTMLElement>("[part=list]")!;
      expect(css(list, "padding-top")).toBe("8px");
      expect(css(list, "padding-left")).toBe("8px");
      expect(css(list, "margin-top")).toBe("-8px");
      expect(css(list, "margin-left")).toBe("-8px");
      const first = tabs(el)[0];
      expect(css(first, "min-width")).toBe("48px");
      expect(first.getBoundingClientRect().width).toBeGreaterThanOrEqual(48);

      await setViewport(400, 800);
      await expect.poll(() => css(first, "min-height")).toBe("44px");
      expect(first.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("centers tabs with align='center', caps overflowing list width, and neutralizes legacy HTML align text-align inheritance", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div style="width: 500px; text-align: start">
        <lustrous-tabs align="center" label="Modes">
          <p id="panel-text" slot="voice">Panel copy stays start-aligned</p>
          <p slot="video">Video</p>
        </lustrous-tabs>
      </div>
    `);
    const el = wrap.querySelector<LustrousTabs>("lustrous-tabs")!;
    el.tabs = [
      { value: "voice", label: "Voice" },
      { value: "video", label: "Video" },
    ];
    await el.updateComplete;

    expect(el.align).toBe("center");
    expect(el.getAttribute("align")).toBe("center");
    expect(css(el, "text-align")).not.toBe("center");
    expect(css(wrap.querySelector<HTMLElement>("#panel-text")!, "text-align")).not.toBe("center");

    const hostRect = el.getBoundingClientRect();
    const firstRect = tabs(el)[0].getBoundingClientRect();
    const lastRect = tabs(el)[1].getBoundingClientRect();
    const leftGap = firstRect.left - hostRect.left;
    const rightGap = hostRect.right - lastRect.right;
    expect(leftGap).toBeGreaterThan(50);
    expect(Math.abs(leftGap - rightGap)).toBeLessThan(2);

    const narrow = await fixture<HTMLElement>(
      `<div style="width: 220px"><lustrous-tabs align="center" label="Many"></lustrous-tabs></div>`,
    );
    const nEl = narrow.querySelector<LustrousTabs>("lustrous-tabs")!;
    nEl.tabs = ["Keyboards", "Mice", "Monitors", "Headsets", "Webcams"].map((label) => ({ label }));
    await nEl.updateComplete;
    const nList = nEl.shadowRoot!.querySelector<HTMLElement>("[part=list]")!;
    expect(nList.scrollWidth).toBeGreaterThan(nList.clientWidth);
    expect(Math.abs(nList.getBoundingClientRect().width - (220 + 16))).toBeLessThan(2);
    expect(Math.abs(tabs(nEl)[0].getBoundingClientRect().left - nEl.getBoundingClientRect().left)).toBeLessThan(2);
  });

  it("synchronizes ArrowLeft and ArrowRight navigation for explicit dir='rtl' and dir='ltr' overrides", async () => {
    const rtl = await fixture<LustrousTabs>(`<lustrous-tabs dir="rtl" label="RTL tabs"></lustrous-tabs>`);
    rtl.tabs = [
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    await rtl.updateComplete;
    expect(tabs(rtl)[0].getBoundingClientRect().left).toBeGreaterThan(tabs(rtl)[1].getBoundingClientRect().left);
    tabs(rtl)[0].focus();
    await userEvent.keyboard("{ArrowLeft}");
    await rtl.updateComplete;
    expect(rtl.value).toBe("two");
    await userEvent.keyboard("{ArrowRight}");
    await rtl.updateComplete;
    expect(rtl.value).toBe("one");

    const ltrInRtlWrap = await fixture<HTMLElement>(
      `<div dir="rtl"><lustrous-tabs dir="ltr" label="LTR override"></lustrous-tabs></div>`,
    );
    const ltr = ltrInRtlWrap.querySelector<LustrousTabs>("lustrous-tabs")!;
    ltr.tabs = [
      { value: "one", label: "One" },
      { value: "two", label: "Two" },
      { value: "three", label: "Three" },
    ];
    await ltr.updateComplete;
    expect(tabs(ltr)[0].getBoundingClientRect().left).toBeLessThan(tabs(ltr)[1].getBoundingClientRect().left);
    tabs(ltr)[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    await ltr.updateComplete;
    expect(ltr.value).toBe("two");
    await userEvent.keyboard("{ArrowLeft}");
    await ltr.updateComplete;
    expect(ltr.value).toBe("one");
  });

  it("scopes aria-controls to the active tab with a matching panel, blocks disabled value selection, and keeps one tab stop when all tabs are disabled", async () => {
    const el = await fixture<LustrousTabs>(
      `<lustrous-tabs label="Scoped" value="disabled-tab"><p slot="a">Panel A</p></lustrous-tabs>`,
    );
    el.tabs = [
      { value: "a", label: "Tab A" },
      { value: "disabled-tab", label: "Disabled", disabled: true },
      { value: "c", label: "Tab C (no panel)" },
    ];
    await el.updateComplete;

    // Disabled value falls back to first enabled tab ("a").
    expect(tabs(el).map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
    expect(tabs(el)[0].getAttribute("aria-controls")).toBe("panel-0");
    expect(tabs(el)[1].hasAttribute("aria-controls")).toBe(false);
    expect(tabs(el)[2].hasAttribute("aria-controls")).toBe(false);
    expect(panel(el)!.id).toBe("panel-0");

    // Selecting a tab without a matching slot omits aria-controls and tabpanel.
    tabs(el)[2].click();
    await el.updateComplete;
    expect(panel(el)).toBeNull();
    expect(tabs(el).every((t) => !t.hasAttribute("aria-controls"))).toBe(true);

    // When all tabs are disabled, first tab retains tabindex="0" with aria-selected="false" and no panel.
    el.tabs = [
      { value: "a", label: "A", disabled: true },
      { value: "b", label: "B", disabled: true },
    ];
    await el.updateComplete;
    expect(tabs(el).map((t) => t.tabIndex)).toEqual([0, -1]);
    expect(tabs(el).map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "false"]);
    expect(panel(el)).toBeNull();
  });

  it("does not receive lustrous-change from light-DOM or Shadow DOM child controls", async () => {
    const tag = "test-tabs-shadow-panel";
    if (!customElements.get(tag)) {
      customElements.define(
        tag,
        class extends HTMLElement {
          constructor() {
            super();
            const root = this.attachShadow({ mode: "open" });
            root.innerHTML = `<lustrous-select label="Shadow role"></lustrous-select><lustrous-switch>Shadow flag</lustrous-switch>`;
          }
        },
      );
    }

    const el = await fixture<LustrousTabs>(`
      <lustrous-tabs label="Panels" value="controls">
        <div slot="controls">
          <lustrous-select id="light-select" label="Light role"></lustrous-select>
          <lustrous-switch id="light-switch">Light flag</lustrous-switch>
          <test-tabs-shadow-panel id="shadow-panel"></test-tabs-shadow-panel>
        </div>
        <div slot="metrics">Metrics</div>
      </lustrous-tabs>
    `);
    el.tabs = [
      { value: "controls", label: "Controls" },
      { value: "metrics", label: "Metrics" },
    ];
    const lightSelect = el.querySelector<LustrousSelect>("#light-select")!;
    const lightSwitch = el.querySelector<LustrousSwitch>("#light-switch")!;
    const shadowPanel = el.querySelector<HTMLElement>("#shadow-panel")!;
    const shadowSelect = shadowPanel.shadowRoot!.querySelector<LustrousSelect>("lustrous-select")!;
    const shadowSwitch = shadowPanel.shadowRoot!.querySelector<LustrousSwitch>("lustrous-switch")!;
    lightSelect.options = [
      { value: "architect", label: "Architect" },
      { value: "platform", label: "Platform" },
    ];
    lightSelect.value = "architect";
    shadowSelect.options = [
      { value: "alpha", label: "Alpha" },
      { value: "beta", label: "Beta" },
    ];
    shadowSelect.value = "alpha";
    await Promise.all([
      el.updateComplete,
      lightSelect.updateComplete,
      lightSwitch.updateComplete,
      shadowSelect.updateComplete,
      shadowSwitch.updateComplete,
    ]);

    const onTabChange = vi.fn();
    const onNativeChange = vi.fn();
    const onLightSelectChange = vi.fn();
    const onShadowSelectChange = vi.fn();
    el.addEventListener("lustrous-change", (e) => {
      onTabChange(e.detail.value);
      el.value = e.detail.value ?? "controls";
    });
    el.addEventListener("change", onNativeChange);
    lightSelect.addEventListener("lustrous-change", (e) => onLightSelectChange(e.detail.value));
    shadowSelect.addEventListener("lustrous-change", (e) => onShadowSelectChange(e.detail.value));

    // Change light-DOM select and switch inside slotted panel.
    lightSelect.shadowRoot!.querySelector<HTMLElement>("[role=combobox]")!.click();
    await lightSelect.updateComplete;
    lightSelect.shadowRoot!.querySelectorAll<HTMLElement>("[role=option]")[1].click();
    await lightSelect.updateComplete;
    lightSwitch.shadowRoot!.querySelector<HTMLButtonElement>("button")!.click();
    await lightSwitch.updateComplete;

    // Change Shadow DOM select and switch inside nested component.
    shadowSelect.shadowRoot!.querySelector<HTMLElement>("[role=combobox]")!.click();
    await shadowSelect.updateComplete;
    shadowSelect.shadowRoot!.querySelectorAll<HTMLElement>("[role=option]")[1].click();
    await shadowSelect.updateComplete;
    shadowSwitch.shadowRoot!.querySelector<HTMLButtonElement>("button")!.click();
    await shadowSwitch.updateComplete;

    expect(onLightSelectChange).toHaveBeenCalledWith("platform");
    expect(onShadowSelectChange).toHaveBeenCalledWith("beta");
    expect(onTabChange).not.toHaveBeenCalled();
    expect(el.value).toBe("controls");
    // Native `change` still bubbles in light DOM for <form> delegation, without piercing Shadow DOM.
    expect(onNativeChange).toHaveBeenCalledTimes(2);
  });

  it("renders compact size='s' and accessible overflow-controls buttons when tabs overflow", async () => {
    const wrap = await fixture<HTMLElement>(
      `<div style="width: 220px"><lustrous-tabs size="s" overflow-controls scroll-left-label="Previous tabs" scroll-right-label="Next tabs" label="Many"></lustrous-tabs></div>`,
    );
    const el = wrap.querySelector<LustrousTabs>("lustrous-tabs")!;
    el.tabs = ["Overview", "Deployments", "Observability", "Security", "Quotas", "Audit"].map((label) => ({ label }));
    await el.updateComplete;
    const startBtn = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=scroll-start]")!;
    const endBtn = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=scroll-end]")!;
    expect(startBtn.getAttribute("aria-label")).toBe("Previous tabs");
    expect(endBtn.getAttribute("aria-label")).toBe("Next tabs");
    await expect.poll(() => endBtn.hidden).toBe(false);
    expect(startBtn.hidden).toBe(true);

    endBtn.click();
    await expect.poll(() => startBtn.hidden).toBe(false);
  });
});
