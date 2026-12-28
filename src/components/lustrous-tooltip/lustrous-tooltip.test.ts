import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousButton } from "../lustrous-button/lustrous-button.js";
import type { LustrousModal } from "../lustrous-modal/lustrous-modal.js";
import type { LustrousPopover } from "../lustrous-popover/lustrous-popover.js";
import type { LustrousTooltip } from "./lustrous-tooltip.js";
import "../lustrous-button/lustrous-button.js";
import "../lustrous-modal/lustrous-modal.js";
import "../lustrous-popover/lustrous-popover.js";
import "./lustrous-tooltip.js";

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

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

  it("sets pointer-events: auto on the bubble and stays open when moving pointer from trigger onto the bubble", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 120px; display: flex; gap: 160px">
        <lustrous-tooltip content="Long tooltip description for magnified reading">
          <button id="trig">Hover me</button>
        </lustrous-tooltip>
        <button id="away">Away</button>
      </div>
    `);
    const tip = wrap.querySelector<LustrousTooltip>("lustrous-tooltip")!;
    const trig = wrap.querySelector<HTMLButtonElement>("#trig")!;
    const away = wrap.querySelector<HTMLButtonElement>("#away")!;
    await tip.updateComplete;
    const bubble = tip.querySelector<HTMLElement>('[slot="bubble"]')!;

    expect(css(bubble, "pointer-events")).toBe("auto");

    await userEvent.hover(trig);
    await expect.poll(() => tip.open).toBe(true);
    await tip.updateComplete;
    bubble.getAnimations().forEach((a) => a.finish());

    // Move pointer across the 6px gap onto the bubble -> tooltip stays open.
    await userEvent.hover(bubble);
    await tick(250);
    expect(tip.open).toBe(true);
    expect(bubble.matches(":popover-open")).toBe(true);

    // Leaving both trigger and bubble closes the tooltip after the hover bridge.
    await userEvent.hover(away);
    await expect.poll(() => tip.open).toBe(false);
  });

  it("closes only the tooltip on Escape when nested inside lustrous-modal or lustrous-popover", async () => {
    const modal = await fixture<LustrousModal>(`
      <lustrous-modal open label="Settings">
        <lustrous-tooltip id="modal-tip" content="More details">
          <button id="modal-btn">Info</button>
        </lustrous-tooltip>
      </lustrous-modal>
    `);
    const modalTip = modal.querySelector<LustrousTooltip>("#modal-tip")!;
    await Promise.all([modal.updateComplete, modalTip.updateComplete]);

    modalTip.open = true;
    await modalTip.updateComplete;
    expect(modal.open).toBe(true);
    expect(modalTip.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => modalTip.open).toBe(false);
    expect(modal.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => modal.open).toBe(false);

    // Inside lustrous-popover (auto mode).
    const popWrap = await fixture<HTMLElement>(`
      <div style="padding: 120px">
        <lustrous-popover open heading="Details">
          <button slot="trigger">Open</button>
          <div slot="content">
            <lustrous-tooltip id="pop-tip" content="Popover hint">
              <button id="pop-btn">Help</button>
            </lustrous-tooltip>
          </div>
        </lustrous-popover>
      </div>
    `);
    const pop = popWrap.querySelector<LustrousPopover>("lustrous-popover")!;
    const popTip = popWrap.querySelector<LustrousTooltip>("#pop-tip")!;
    await Promise.all([pop.updateComplete, popTip.updateComplete]);

    popTip.open = true;
    await popTip.updateComplete;
    expect(pop.open).toBe(true);
    expect(popTip.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => popTip.open).toBe(false);
    expect(pop.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => pop.open).toBe(false);
  });

  it("wires aria-description on custom-element triggers and .anchor targets without clobbering caller attributes", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-tooltip id="ce-tip" content="Saves the current document">
          <lustrous-button id="ce-btn" aria-description="Shortcut Cmd+S">Save</lustrous-button>
        </lustrous-tooltip>
        <button id="anchor-target" aria-description="Caller anchor hint">Anchor</button>
        <lustrous-tooltip id="anchor-tip" content="Anchored tooltip text"></lustrous-tooltip>
      </div>
    `);
    const ceTip = wrap.querySelector<LustrousTooltip>("#ce-tip")!;
    const ceBtn = wrap.querySelector<LustrousButton>("#ce-btn")!;
    const anchorTarget = wrap.querySelector<HTMLButtonElement>("#anchor-target")!;
    const anchorTip = wrap.querySelector<LustrousTooltip>("#anchor-tip")!;
    await Promise.all([ceTip.updateComplete, ceBtn.updateComplete, anchorTip.updateComplete]);

    // Custom-element host receives merged aria-description without eagerly creating a bubble node while closed.
    expect(ceTip.querySelector('[slot="bubble"]')).toBeNull();
    expect(anchorTip.querySelector('[slot="bubble"]')).toBeNull();
    expect(ceBtn.hasAttribute("aria-describedby")).toBe(false);
    expect(ceBtn.getAttribute("aria-description")).toBe("Shortcut Cmd+S. Saves the current document");
    await ceBtn.updateComplete;
    const innerBtn = ceBtn.shadowRoot!.querySelector("button")!;
    const descId = innerBtn.getAttribute("aria-describedby");
    expect(descId).toBeTruthy();
    expect(ceBtn.shadowRoot!.getElementById(descId!)?.textContent).toBe("Shortcut Cmd+S. Saves the current document");

    // Disabling or disconnecting restores caller aria-description.
    ceTip.disabled = true;
    await ceTip.updateComplete;
    expect(ceBtn.getAttribute("aria-description")).toBe("Shortcut Cmd+S");

    ceTip.disabled = false;
    await ceTip.updateComplete;
    expect(ceBtn.getAttribute("aria-description")).toBe("Shortcut Cmd+S. Saves the current document");

    ceTip.remove();
    expect(ceBtn.getAttribute("aria-description")).toBe("Shortcut Cmd+S");

    // .anchor mode sets aria-description while open and restores caller attribute on close.
    anchorTip.anchor = anchorTarget;
    await anchorTip.updateComplete;
    expect(anchorTarget.getAttribute("aria-description")).toBe("Caller anchor hint");

    anchorTip.open = true;
    await anchorTip.updateComplete;
    expect(anchorTarget.getAttribute("aria-description")).toBe("Caller anchor hint. Anchored tooltip text");

    anchorTip.open = false;
    await anchorTip.updateComplete;
    expect(anchorTarget.getAttribute("aria-description")).toBe("Caller anchor hint");
  });
});
