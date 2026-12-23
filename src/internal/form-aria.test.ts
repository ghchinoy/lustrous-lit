import { describe, expect, it } from "vitest";
import { fixture } from "../test/fixture.js";
import "../components/lustrous-checkbox/lustrous-checkbox.js";
import "../components/lustrous-switch/lustrous-switch.js";
import "../components/lustrous-text-input/lustrous-text-input.js";
import "../components/lustrous-text-area/lustrous-text-area.js";
import "../components/lustrous-select/lustrous-select.js";
import "../components/lustrous-search-bar/lustrous-search-bar.js";
import "../components/lustrous-radio-group/lustrous-radio-group.js";

interface ControlSpec {
  readonly tag: string;
  readonly markup: string;
  readonly controlSelector: string;
}

const FORM_CONTROLS: readonly ControlSpec[] = [
  {
    tag: "lustrous-checkbox",
    markup: `<lustrous-checkbox aria-invalid="true" aria-describedby="ext-a ext-b">Accept</lustrous-checkbox>`,
    controlSelector: "input[type=checkbox]",
  },
  {
    tag: "lustrous-switch",
    markup: `<lustrous-switch aria-invalid="true" aria-describedby="ext-a ext-b">Notifications</lustrous-switch>`,
    controlSelector: "button[role=switch]",
  },
  {
    tag: "lustrous-text-input",
    markup: `<lustrous-text-input label="Name" aria-invalid="true" aria-describedby="ext-a ext-b"></lustrous-text-input>`,
    controlSelector: "input.control",
  },
  {
    tag: "lustrous-text-area",
    markup: `<lustrous-text-area label="Bio" aria-invalid="true" aria-describedby="ext-a ext-b"></lustrous-text-area>`,
    controlSelector: "textarea.control",
  },
  {
    tag: "lustrous-select",
    markup: `<lustrous-select label="Region" aria-invalid="true" aria-describedby="ext-a ext-b"><option value="us">US</option></lustrous-select>`,
    controlSelector: "button[role=combobox]",
  },
  {
    tag: "lustrous-search-bar",
    markup: `<lustrous-search-bar aria-label="Filter" aria-invalid="true" aria-describedby="ext-a ext-b"></lustrous-search-bar>`,
    controlSelector: "input[type=search]",
  },
  {
    tag: "lustrous-radio-group",
    markup: `<lustrous-radio-group label="Plan" aria-invalid="true" aria-describedby="ext-a ext-b"><lustrous-radio value="pro">Pro</lustrous-radio></lustrous-radio-group>`,
    controlSelector: "[role=radiogroup]",
  },
];

describe("FormAriaController across all seven form controls", () => {
  for (const spec of FORM_CONTROLS) {
    it(`forwards host aria-invalid and mirrors live aria-describedby on <${spec.tag}>`, async () => {
      const wrap = await fixture<HTMLElement>(`
        <div>
          ${spec.markup}
          <p id="ext-a">External hint</p>
          <p id="ext-b">Server error</p>
        </div>
      `);
      const host = wrap.querySelector<HTMLElement & { updateComplete: Promise<boolean> }>(spec.tag)!;
      const extA = wrap.querySelector<HTMLElement>("#ext-a")!;
      await host.updateComplete;
      // Second microtask flush in case late sibling resolved on hostUpdated
      await host.updateComplete;

      const control = host.shadowRoot!.querySelector<HTMLElement>(spec.controlSelector)!;
      expect(control.getAttribute("aria-invalid")).toBe("true");

      const describedByIds = (control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
      expect(describedByIds.length).toBeGreaterThan(0);
      const mirrorId = describedByIds.at(-1)!;
      const mirrorNode = host.shadowRoot!.getElementById(mirrorId)!;
      expect(mirrorNode).toBeTruthy();
      expect(mirrorNode.classList.contains("sr-only")).toBe(true);
      expect(mirrorNode.textContent).toBe("External hint Server error");

      // Dynamic light-DOM update propagates via MutationObserver
      extA.textContent = "Updated external hint";
      await expect.poll(() => host.shadowRoot!.getElementById(mirrorId)?.textContent).toBe(
        "Updated external hint Server error",
      );

      // Clearing host aria-invalid and aria-describedby removes forwarded attributes
      host.setAttribute("aria-invalid", "false");
      host.removeAttribute("aria-describedby");
      await host.updateComplete;
      expect(control.hasAttribute("aria-invalid")).toBe(false);
      expect(host.shadowRoot!.getElementById(mirrorId)).toBeNull();
    });
  }
});
