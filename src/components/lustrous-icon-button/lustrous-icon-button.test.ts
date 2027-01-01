import { describe, expect, it } from "vitest";
import { css, fixture, setViewport } from "../../test/fixture.js";
import type { LustrousIconButton } from "./lustrous-icon-button.js";
import "./lustrous-icon-button.js";

describe("lustrous-icon-button", () => {
  it("forwards aria-label and renders unread badge", async () => {
    const el = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="bell" badge aria-label="Notifications (1 unread)"></lustrous-icon-button>`,
    );
    expect(el.shadowRoot!.querySelector("button")!.getAttribute("aria-label")).toBe("Notifications (1 unread)");
    expect(el.shadowRoot!.querySelector("lustrous-badge-indicator")).not.toBeNull();
  });

  it("expands size=s to a 44px minimum touch target at <=768px", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="search" size="s" aria-label="Search"></lustrous-icon-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    expect(css(btn, "width")).toBe("36px");
    await setViewport(400, 800);
    await expect.poll(() => parseFloat(css(btn, "width"))).toBeGreaterThanOrEqual(44);
    await expect.poll(() => parseFloat(css(btn, "height"))).toBeGreaterThanOrEqual(44);
    await setViewport(1200, 800);
  });

  it("reflects icon-filled and supports aria-disabled='true' via LustrousButtonBase", async () => {
    const el = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="stop" icon-filled aria-label="Stop"></lustrous-icon-button>`,
    );
    expect(el.iconFilled).toBe(true);
    expect(el.hasAttribute("icon-filled")).toBe(true);
    expect(el.shadowRoot!.querySelector("svg")).not.toBeNull();

    el.iconFilled = false;
    await el.updateComplete;
    expect(el.hasAttribute("icon-filled")).toBe(false);

    const disabledBtn = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="settings" aria-disabled="true" aria-label="Settings"></lustrous-icon-button>`,
    );
    const btn = disabledBtn.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(css(btn, "cursor")).toBe("default");
    expect(css(btn, "pointer-events")).toBe("auto");
    disabledBtn.focus();
    expect(disabledBtn.shadowRoot!.activeElement).toBe(btn);
    let prevented: boolean | undefined;
    disabledBtn.addEventListener("click", (e) => {
      prevented = e.defaultPrevented;
    });
    btn.click();
    expect(prevented).toBe(true);
  });

  it("respects --lustrous-icon-button-size-m override", async () => {
    const el = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="bolt" aria-label="Bolt" style="--lustrous-icon-button-size-m: 56px;"></lustrous-icon-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(css(btn, "width")).toBe("56px");
    expect(css(btn, "height")).toBe("56px");
  });

  it("exposes unread badge description via aria-describedby with customizable badge-label", async () => {
    const el = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="bolt" aria-label="Notifications" badge></lustrous-icon-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(btn.getAttribute("aria-describedby")).toBe("badge-desc");
    expect(el.shadowRoot!.getElementById("badge-desc")?.textContent).toBe("Unread notification");

    el.badgeLabel = "3 unread alerts";
    await el.updateComplete;
    expect(el.shadowRoot!.getElementById("badge-desc")?.textContent).toBe("3 unread alerts");

    el.badge = false;
    await el.updateComplete;
    expect(btn.hasAttribute("aria-describedby")).toBe(false);
    expect(el.shadowRoot!.getElementById("badge-desc")).toBeNull();
  });

  it("supports loading state (spinner, aria-busy, click suppression) and touch-target hit-area expansion", async () => {
    const el = await fixture<LustrousIconButton>(
      `<lustrous-icon-button icon="bolt" size="xs" loading touch-target aria-label="Syncing"></lustrous-icon-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(el.shadowRoot!.querySelector("lustrous-spinner")).not.toBeNull();
    expect(btn.getAttribute("aria-busy")).toBe("true");
    expect(el.hasAttribute("touch-target")).toBe(true);

    let clicked = false;
    el.addEventListener("click", () => {
      clicked = true;
    });
    btn.click();
    expect(clicked).toBe(false);

    el.loading = false;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector("lustrous-spinner")).toBeNull();
    expect(btn.hasAttribute("aria-busy")).toBe(false);
  });
});
