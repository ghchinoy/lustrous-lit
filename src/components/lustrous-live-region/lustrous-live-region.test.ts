import { describe, expect, it, vi } from "vitest";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousLiveRegion } from "./lustrous-live-region.js";
import "./lustrous-live-region.js";

const region = (el: LustrousLiveRegion) => el.shadowRoot!.querySelector<HTMLSpanElement>("[part=region]")!;

describe("lustrous-live-region", () => {
  it("renders visually hidden and empty first, then commits trimmed message after 100ms", async () => {
    const el = await fixture<LustrousLiveRegion>(`<lustrous-live-region message="  Saved changes  "></lustrous-live-region>`);
    const span = region(el);
    expect(span.getAttribute("aria-live")).toBe("polite");
    expect(span.getAttribute("aria-atomic")).toBe("true");
    expect(span.hasAttribute("role")).toBe(false);
    expect(span.textContent).toBe("");
    expect(css(el, "position")).toBe("absolute");
    expect(css(el, "width")).toBe("1px");
    expect(css(el, "height")).toBe("1px");
    expect(css(el, "clip-path")).toBe("inset(50%)");
    expect(css(span, "position")).toBe("absolute");

    await expect.poll(() => span.textContent).toBe("Saved changes");
  });

  it("applies region-role='status' without shadowing HTMLElement.role", async () => {
    const el = await fixture<LustrousLiveRegion>(
      `<lustrous-live-region region-role="status" message="Thinking…"></lustrous-live-region>`,
    );
    const span = region(el);
    expect(el.regionRole).toBe("status");
    expect(el.getAttribute("region-role")).toBe("status");
    expect(el.hasAttribute("role")).toBe(false);
    expect(span.getAttribute("role")).toBe("status");

    await expect.poll(() => span.textContent).toBe("Thinking…");

    // Changing region-role alone does not clear or restart an active announcement.
    el.regionRole = "";
    await el.updateComplete;
    expect(span.hasAttribute("role")).toBe(false);
    expect(span.textContent).toBe("Thinking…");
  });

  it("clears synchronously when message becomes empty or whitespace", async () => {
    const el = await fixture<LustrousLiveRegion>(`<lustrous-live-region message="Step 1"></lustrous-live-region>`);
    const span = region(el);
    await expect.poll(() => span.textContent).toBe("Step 1");

    const onClear = vi.fn();
    el.addEventListener("lustrous-clear", onClear);

    el.message = "   ";
    await el.updateComplete;
    expect(span.textContent).toBe("");
    expect(onClear).not.toHaveBeenCalled();
  });

  it("forces an empty-commit gap and re-announces identical text when announcement-key changes", async () => {
    const el = await fixture<LustrousLiveRegion>(
      `<lustrous-live-region message="Reply received" announcement-key="1"></lustrous-live-region>`,
    );
    const span = region(el);
    await expect.poll(() => span.textContent).toBe("Reply received");

    el.announcementKey = "2";
    await el.updateComplete;
    // Synchronously cleared to create an empty-commit gap before re-announcing.
    expect(span.textContent).toBe("");

    await expect.poll(() => span.textContent).toBe("Reply received");
  });

  it("auto-clears after clear-after-ms and fires non-bubbling lustrous-clear", async () => {
    const wrap = await fixture<HTMLDivElement>(
      `<div><lustrous-live-region message="Copied" clear-after-ms="120"></lustrous-live-region></div>`,
    );
    const el = wrap.querySelector<LustrousLiveRegion>("lustrous-live-region")!;
    const span = region(el);
    const onClear = vi.fn();
    const onAncestorClear = vi.fn();
    let eventProps: { bubbles: boolean; composed: boolean } | undefined;
    wrap.addEventListener("lustrous-clear", onAncestorClear);
    el.addEventListener("lustrous-clear", (e) => {
      onClear();
      eventProps = { bubbles: e.bubbles, composed: e.composed };
      el.message = "";
    });

    await expect.poll(() => span.textContent).toBe("Copied");
    expect(onClear).not.toHaveBeenCalled();

    await expect.poll(() => span.textContent).toBe("");
    expect(onClear).toHaveBeenCalledOnce();
    expect(onAncestorClear).not.toHaveBeenCalled();
    expect(eventProps).toEqual({ bubbles: false, composed: false });
  });

  it("cancels pending timers on disconnect and announces cleanly on reconnect", async () => {
    const host = await fixture<HTMLDivElement>(`<div></div>`);
    const el = document.createElement("lustrous-live-region");
    el.message = "Detached notice";
    el.clearAfterMs = 80;
    const onClear = vi.fn();
    el.addEventListener("lustrous-clear", onClear);

    host.append(el);
    await el.updateComplete;
    expect(region(el).textContent).toBe("");

    // Disconnect before the 100ms delay completes.
    el.remove();
    await new Promise((r) => setTimeout(r, 220));
    expect(region(el).textContent).toBe("");
    expect(onClear).not.toHaveBeenCalled();

    // Reconnect: renders empty first, announces after 100ms, then auto-clears.
    host.append(el);
    await el.updateComplete;
    expect(region(el).textContent).toBe("");
    await expect.poll(() => region(el).textContent).toBe("Detached notice");
    await expect.poll(() => onClear.mock.calls.length).toBe(1);
    expect(region(el).textContent).toBe("");
  });
});
