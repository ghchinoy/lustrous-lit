import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import type { LustrousPressable } from "./lustrous-pressable.js";
import "./lustrous-pressable.js";

describe("lustrous-pressable", () => {
  it("renders an inner button with class 'inner state-layer focus-ring' and applies padding inside .inner", async () => {
    const el = await fixture<LustrousPressable>(
      `<lustrous-pressable padding="l" border-radius="m" aria-label="Select plan">Pro</lustrous-pressable>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("button.inner")!;
    expect(btn).toBeTruthy();
    expect(btn.classList.contains("inner")).toBe(true);
    expect(btn.classList.contains("state-layer")).toBe(true);
    expect(btn.classList.contains("focus-ring")).toBe(true);
    expect(btn.getAttribute("aria-label")).toBe("Select plan");
    expect(css(el, "padding-top")).toBe("0px");
    expect(css(btn, "padding-top")).toBe("16px");
    expect(css(btn, "padding-left")).toBe("16px");
  });

  it("renders an anchor when href is set and forwards target, rel, and download", async () => {
    const el = await fixture<LustrousPressable>(
      `<lustrous-pressable href="/report.csv" target="_blank" download="report.csv">Export</lustrous-pressable>`,
    );
    const a = el.shadowRoot!.querySelector<HTMLAnchorElement>("a.inner")!;
    expect(a).toBeTruthy();
    expect(a.getAttribute("href")).toBe("/report.csv");
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(a.getAttribute("download")).toBe("report.csv");
  });

  it("supports selected, disabled, and focusable='false'", async () => {
    const el = await fixture<LustrousPressable>(
      `<lustrous-pressable selected focusable="false">Option A</lustrous-pressable>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("button.inner")!;
    expect(el.hasAttribute("selected")).toBe(true);
    expect(el.focusable).toBe(false);
    expect(btn.classList.contains("focus-ring")).toBe(false);
    expect(btn.getAttribute("tabindex")).toBe("-1");

    const disabledLink = await fixture<LustrousPressable>(
      `<lustrous-pressable href="/secret" disabled>Locked</lustrous-pressable>`,
    );
    const onClick = vi.fn();
    disabledLink.addEventListener("click", onClick);
    const a = disabledLink.shadowRoot!.querySelector<HTMLAnchorElement>("a.inner")!;
    expect(a.hasAttribute("href")).toBe(false);
    expect(a.getAttribute("aria-disabled")).toBe("true");
    expect(a.getAttribute("role")).toBe("link");
    a.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("supports aria-disabled='true' on buttons and links while keeping focusability and default-prevented clicks", async () => {
    const btnEl = await fixture<LustrousPressable>(`<lustrous-pressable aria-disabled="true">Option</lustrous-pressable>`);
    const btn = btnEl.shadowRoot!.querySelector<HTMLButtonElement>("button.inner")!;
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(css(btnEl, "opacity")).toBe("0.38");
    expect(css(btn, "cursor")).toBe("default");
    expect(css(btn, "pointer-events")).toBe("auto");
    btn.focus();
    expect(btnEl.shadowRoot!.activeElement).toBe(btn);
    let prevented: boolean | undefined;
    btnEl.addEventListener("click", (e) => {
      prevented = e.defaultPrevented;
    });
    btn.click();
    expect(prevented).toBe(true);

    const linkEl = await fixture<LustrousPressable>(
      `<lustrous-pressable href="/details" aria-disabled="true">Details</lustrous-pressable>`,
    );
    const a = linkEl.shadowRoot!.querySelector<HTMLAnchorElement>("a.inner")!;
    expect(a.getAttribute("href")).toBe("/details");
    expect(a.hasAttribute("tabindex")).toBe(false);
    expect(a.hasAttribute("role")).toBe(false);
    expect(a.getAttribute("aria-disabled")).toBe("true");
    let linkPrevented: boolean | undefined;
    linkEl.addEventListener("click", (e) => {
      linkPrevented = e.defaultPrevented;
    });
    a.click();
    expect(linkPrevented).toBe(true);
  });

  it("suppresses focus ring on pointer click and pointer-triggered focus while showing ring on keyboard Tab", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 24px">
        <button id="before">Before</button>
        <lustrous-pressable id="card" padding="m">Card</lustrous-pressable>
        <button id="pointer-trigger">Focus card</button>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const card = wrap.querySelector<LustrousPressable>("#card")!;
    const trigger = wrap.querySelector<HTMLButtonElement>("#pointer-trigger")!;
    const inner = card.shadowRoot!.querySelector<HTMLElement>("button.inner")!;

    // Direct pointer click suppresses the focus ring via native :focus-visible.
    await userEvent.click(inner);
    expect(css(inner, "outline-style")).toBe("none");

    // Pointer-triggered programmatic focus (such as opening a surface by pointer) also suppresses the ring.
    trigger.addEventListener("click", () => card.focus());
    await userEvent.click(trigger);
    expect(card.shadowRoot!.activeElement).toBe(inner);
    expect(css(inner, "outline-style")).toBe("none");

    // Keyboard Tab navigation displays the focus ring.
    before.focus();
    await userEvent.tab();
    expect(card.shadowRoot!.activeElement).toBe(inner);
    expect(css(inner, "outline-style")).toBe("solid");
    expect(parseFloat(css(inner, "outline-width"))).toBeGreaterThanOrEqual(2);
    expect(css(inner, "outline-offset")).toBe("2px");
  });

  it("uses --lustrous-focus-ring-color on surface-inverted pressables instead of currentColor", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 24px">
        <button id="before" type="button">Before</button>
        <lustrous-pressable id="inverted" background="surface-inverted" padding="m">Inverted Card</lustrous-pressable>
        <div id="on-surface-probe" style="color: var(--lustrous-color-on-surface)"></div>
      </div>
    `);
    const before = wrap.querySelector<HTMLButtonElement>("#before")!;
    const inverted = wrap.querySelector<LustrousPressable>("#inverted")!;
    const inner = inverted.shadowRoot!.querySelector<HTMLElement>("button.inner")!;
    const onSurfaceColor = css(wrap.querySelector("#on-surface-probe")!, "color");

    before.focus();
    await userEvent.tab();
    expect(inverted.shadowRoot!.activeElement).toBe(inner);
    expect(css(inner, "outline-style")).toBe("solid");
    expect(css(inner, "outline-color")).toBe(onSurfaceColor);
    expect(css(inner, "outline-color")).not.toBe(css(inner, "color"));
  });
});
