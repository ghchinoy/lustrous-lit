import { describe, expect, it } from "vitest";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousTooltip } from "./lustrous-tooltip.js";
import "./lustrous-tooltip.js";

describe("lustrous-tooltip", () => {
  it("stays hidden when closed, consumes --lustrous-tooltip-max-width, and opens into top layer when open=true", async () => {
    const el = await fixture<HTMLElement>(
      `<div style="padding: 40px"><lustrous-tooltip content="Save"><button>S</button></lustrous-tooltip></div>`,
    );
    const tip = el.querySelector<LustrousTooltip>("lustrous-tooltip")!;
    await tip.updateComplete;
    const bubble = tip.querySelector<HTMLElement>('[slot="bubble"]')!;
    expect(bubble.checkVisibility()).toBe(false);

    tip.open = true;
    await tip.updateComplete;
    expect(bubble.matches(":popover-open")).toBe(true);
    expect(bubble.checkVisibility()).toBe(true);
    expect(css(bubble, "max-width")).toBe("200px");

    tip.style.setProperty("--lustrous-tooltip-max-width", "260px");
    expect(css(bubble, "max-width")).toBe("260px");
  });

  it("merges and removes only its own bubble id in aria-describedby on open, close, disable, reslot, and disconnect", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <span id="hint-a">Hint A</span>
        <span id="hint-b">Hint B</span>
        <lustrous-tooltip content="Extra info">
          <button id="btn" aria-describedby="hint-a hint-b hint-a">Action</button>
        </lustrous-tooltip>
      </div>
    `);
    const tip = wrap.querySelector<LustrousTooltip>("lustrous-tooltip")!;
    const btn = wrap.querySelector<HTMLButtonElement>("#btn")!;
    await tip.updateComplete;
    const bubble = tip.querySelector<HTMLElement>('[slot="bubble"]')!;
    const id = bubble.id;

    expect(btn.getAttribute("aria-describedby")).toBe(`hint-a hint-b ${id}`);

    // Opening and closing preserves caller aria-describedby tokens.
    tip.open = true;
    await tip.updateComplete;
    expect(btn.getAttribute("aria-describedby")).toBe(`hint-a hint-b ${id}`);

    tip.open = false;
    await tip.updateComplete;
    expect(btn.getAttribute("aria-describedby")).toBe(`hint-a hint-b ${id}`);

    // Disabling removes only the tooltip bubble id and preserves existing tokens.
    tip.disabled = true;
    await tip.updateComplete;
    expect(btn.getAttribute("aria-describedby")).toBe("hint-a hint-b");

    tip.disabled = false;
    await tip.updateComplete;
    expect(btn.getAttribute("aria-describedby")).toBe(`hint-a hint-b ${id}`);

    // Reslotting removes bubble id from the old trigger while preserving caller tokens.
    const nextBtn = document.createElement("button");
    nextBtn.textContent = "Next";
    btn.replaceWith(nextBtn);
    await expect.poll(() => btn.getAttribute("aria-describedby")).toBe("hint-a hint-b");
    await expect.poll(() => nextBtn.getAttribute("aria-describedby")).toBe(id);

    // Disconnecting cleans up bubble id and removes aria-describedby when no caller tokens remain.
    tip.remove();
    expect(nextBtn.hasAttribute("aria-describedby")).toBe(false);

    // Reconnecting re-attaches bubble id onto the retained trigger.
    wrap.append(tip);
    await tip.updateComplete;
    expect(nextBtn.getAttribute("aria-describedby")).toBe(id);
  });
});
