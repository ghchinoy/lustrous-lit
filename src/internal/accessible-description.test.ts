import { describe, expect, it, vi } from "vitest";
import { fixture } from "../test/fixture.js";
import "../components/lustrous-button/lustrous-button.js";
import "../components/lustrous-link/lustrous-link.js";
import "../components/lustrous-list/lustrous-list.js";
import "../components/lustrous-pressable/lustrous-pressable.js";
import "../components/lustrous-tooltip/lustrous-tooltip.js";
import type { LustrousButton } from "../components/lustrous-button/lustrous-button.js";
import type { LustrousLink } from "../components/lustrous-link/lustrous-link.js";
import type { LustrousListItem } from "../components/lustrous-list/lustrous-list.js";
import type { LustrousPressable } from "../components/lustrous-pressable/lustrous-pressable.js";

describe("AccessibleDescriptionController", () => {
  it("forwards host aria-description and mirrors live aria-describedby on <lustrous-pressable>, <lustrous-link>, <lustrous-list-item>, and <lustrous-button>", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <p id="desc-1">Live topology summary</p>
        <p id="desc-2">Updated every 30s</p>
        <lustrous-pressable aria-describedby="desc-1 desc-2">Expand</lustrous-pressable>
        <lustrous-link href="/docs" aria-description="Opens API docs" aria-describedby="desc-1">Docs</lustrous-link>
        <lustrous-list-item label="Production" aria-describedby="desc-1"></lustrous-list-item>
        <lustrous-list-item label="Static row" static aria-describedby="desc-1"></lustrous-list-item>
        <lustrous-button aria-description="Shortcut Cmd+K" aria-describedby="desc-2">Search</lustrous-button>
      </div>
    `);

    const pressable = wrap.querySelector<LustrousPressable>("lustrous-pressable")!;
    const link = wrap.querySelector<LustrousLink>("lustrous-link")!;
    const [interactiveItem, staticItem] = wrap.querySelectorAll<LustrousListItem>("lustrous-list-item");
    const button = wrap.querySelector<LustrousButton>("lustrous-button")!;
    await Promise.all([
      pressable.updateComplete,
      link.updateComplete,
      interactiveItem.updateComplete,
      staticItem.updateComplete,
      button.updateComplete,
    ]);

    const pBtn = pressable.shadowRoot!.querySelector<HTMLButtonElement>("[part=inner]")!;
    expect(pBtn.getAttribute("aria-describedby")).toBe("a11y-desc");
    expect(pressable.shadowRoot!.getElementById("a11y-desc")?.textContent).toBe("Live topology summary Updated every 30s");

    const lA = link.shadowRoot!.querySelector<HTMLAnchorElement>("[part=link]")!;
    expect(lA.getAttribute("aria-describedby")).toBe("a11y-desc");
    expect(link.shadowRoot!.getElementById("a11y-desc")?.textContent).toBe("Opens API docs Live topology summary");

    const iBtn = interactiveItem.shadowRoot!.querySelector<HTMLButtonElement>("[part=row]")!;
    expect(iBtn.getAttribute("aria-describedby")).toBe("a11y-desc");
    expect(interactiveItem.shadowRoot!.getElementById("a11y-desc")?.textContent).toBe("Live topology summary");

    // Static list items skip mirroring
    expect(staticItem.shadowRoot!.getElementById("a11y-desc")).toBeNull();

    const bBtn = button.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(bBtn.getAttribute("aria-describedby")).toBe("btn-desc");
    expect(button.shadowRoot!.getElementById("btn-desc")?.textContent).toBe("Shortcut Cmd+K Updated every 30s");

    // Live mutation of referenced element propagates automatically
    wrap.querySelector("#desc-1")!.textContent = "Degraded in us-east1";
    await expect
      .poll(() => pressable.shadowRoot!.getElementById("a11y-desc")?.textContent)
      .toBe("Degraded in us-east1 Updated every 30s");
    await expect
      .poll(() => interactiveItem.shadowRoot!.getElementById("a11y-desc")?.textContent)
      .toBe("Degraded in us-east1");

    // Clearing aria-describedby removes mirrored span cleanly
    pressable.removeAttribute("aria-describedby");
    await pressable.updateComplete;
    expect(pBtn.hasAttribute("aria-describedby")).toBe(false);
    expect(pressable.shadowRoot!.getElementById("a11y-desc")).toBeNull();
  });

  it("exposes <lustrous-tooltip> description on <lustrous-pressable>, <lustrous-link>, and <lustrous-list-item>", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <lustrous-tooltip content="Inspect live topology">
          <lustrous-pressable>Card</lustrous-pressable>
        </lustrous-tooltip>
        <lustrous-tooltip content="External reference">
          <lustrous-link href="/ref">Reference</lustrous-link>
        </lustrous-tooltip>
        <lustrous-tooltip content="Switch environment">
          <lustrous-list-item label="Prod"></lustrous-list-item>
        </lustrous-tooltip>
      </div>
    `);
    const pressable = wrap.querySelector<LustrousPressable>("lustrous-pressable")!;
    const link = wrap.querySelector<LustrousLink>("lustrous-link")!;
    const item = wrap.querySelector<LustrousListItem>("lustrous-list-item")!;

    await expect
      .poll(() => pressable.shadowRoot!.getElementById("a11y-desc")?.textContent)
      .toBe("Inspect live topology");
    await expect.poll(() => link.shadowRoot!.getElementById("a11y-desc")?.textContent).toBe("External reference");
    await expect.poll(() => item.shadowRoot!.getElementById("a11y-desc")?.textContent).toBe("Switch environment");
  });

  it("skips redundant getElementById lookups on steady-state reactive updates", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <p id="steady-desc">Steady description</p>
        <lustrous-button aria-describedby="steady-desc">Action</lustrous-button>
      </div>
    `);
    const button = wrap.querySelector<LustrousButton>("lustrous-button")!;
    await button.updateComplete;
    expect(button.shadowRoot!.getElementById("btn-desc")?.textContent).toBe("Steady description");

    const spy = vi.spyOn(document, "getElementById");
    try {
      button.variant = "tonal";
      await button.updateComplete;
      button.size = "s";
      await button.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
