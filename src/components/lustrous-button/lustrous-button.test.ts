import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import { setLustrousTheme } from "../../theme/theme.js";
import "../lustrous-box/lustrous-box.js";
import { lustrousButtonStyles, type LustrousButton } from "./lustrous-button.js";
import "./lustrous-button.js";

describe("lustrous-button", () => {
  it("submits and resets native forms and renders links when href is set", async () => {
    let submitted = false;
    const form = await fixture<HTMLFormElement>(
      `<form><input name="q" value="a" /><lustrous-button type="submit">Send</lustrous-button></form>`,
    );
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      submitted = true;
    });
    const btn = form.querySelector<LustrousButton>("lustrous-button")!;
    await btn.updateComplete;
    btn.shadowRoot!.querySelector("button")!.click();
    expect(submitted).toBe(true);

    const link = await fixture<LustrousButton>(`<lustrous-button href="/docs">Docs</lustrous-button>`);
    expect(link.shadowRoot!.querySelector("a")!.getAttribute("href")).toBe("/docs");
  });

  it("supports variant=primary and expands size=s to a 44px minimum touch target at <=768px", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousButton>(
      `<lustrous-button variant="primary" size="s">Save</lustrous-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    expect(btn.classList.contains("variant-primary")).toBe(true);
    expect(css(btn, "height")).toBe("36px");

    await setViewport(400, 800);
    await expect.poll(() => parseFloat(css(btn, "height"))).toBeGreaterThanOrEqual(44);
    await setViewport(1200, 800);
  });

  it("supports aria-disabled='true' on buttons, submit buttons, and links while keeping focus and observable default-prevented clicks", async () => {
    const form = await fixture<HTMLFormElement>(
      `<form><lustrous-button type="submit" aria-disabled="true">Send</lustrous-button></form>`,
    );
    const onSubmit = vi.fn((e: Event) => e.preventDefault());
    form.addEventListener("submit", onSubmit);
    const el = form.querySelector<LustrousButton>("lustrous-button")!;
    await el.updateComplete;
    const btn = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(btn.disabled).toBe(false);
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(css(btn, "cursor")).toBe("default");
    expect(css(btn, "pointer-events")).toBe("auto");
    el.focus();
    expect(el.shadowRoot!.activeElement).toBe(btn);

    let prevented: boolean | undefined;
    el.addEventListener("click", (e) => {
      prevented = e.defaultPrevented;
    });
    btn.click();
    expect(prevented).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();

    const link = await fixture<LustrousButton>(`<lustrous-button href="/docs" aria-disabled="true">Docs</lustrous-button>`);
    const a = link.shadowRoot!.querySelector<HTMLAnchorElement>("[part=button]")!;
    expect(a.getAttribute("href")).toBe("/docs");
    expect(a.hasAttribute("tabindex")).toBe(false);
    expect(a.hasAttribute("role")).toBe(false);
    expect(a.getAttribute("aria-disabled")).toBe("true");
    let linkPrevented: boolean | undefined;
    link.addEventListener("click", (e) => {
      linkPrevented = e.defaultPrevented;
    });
    a.click();
    expect(linkPrevented).toBe(true);

    // Native disabled does not emit a contradictory aria-disabled="false".
    const both = await fixture<LustrousButton>(`<lustrous-button disabled aria-disabled="false">Off</lustrous-button>`);
    const bothBtn = both.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(bothBtn.disabled).toBe(true);
    expect(bothBtn.hasAttribute("aria-disabled")).toBe(false);
    both.setAttribute("aria-disabled", "true");
    await both.updateComplete;
    expect(bothBtn.getAttribute("aria-disabled")).toBe("true");
  });

  it("allows slotted labels to shrink and truncate inside constrained flex buttons via min-width: 0", async () => {
    const el = await fixture<LustrousButton>(
      `<lustrous-button style="max-width: 120px"><span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">A very long button label that should truncate cleanly</span></lustrous-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
    const label = el.querySelector<HTMLElement>("span")!;
    expect(css(btn, "min-width")).toBe("0px");
    expect(css(label, "min-width")).toBe("0px");
    expect(btn.getBoundingClientRect().width).toBeLessThanOrEqual(120.5);
  });

  it("forwards aria-description to the inner button and link via a shadow-local sr-only aria-describedby span", async () => {
    const el = await fixture<LustrousButton>(
      `<lustrous-button aria-description="Opens in a new window">Continue</lustrous-button>`,
    );
    const btn = el.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
    expect(btn.getAttribute("aria-describedby")).toBe("btn-desc");
    const desc = el.shadowRoot!.getElementById("btn-desc")!;
    expect(desc).toBeTruthy();
    expect(desc.classList.contains("sr-only")).toBe(true);
    expect(desc.textContent).toBe("Opens in a new window");

    el.ariaDescription = "  Starts export  ";
    await el.updateComplete;
    expect(el.shadowRoot!.getElementById("btn-desc")!.textContent).toBe("Starts export");

    el.setAttribute("aria-description", "   ");
    await el.updateComplete;
    expect(btn.hasAttribute("aria-describedby")).toBe(false);
    expect(el.shadowRoot!.getElementById("btn-desc")).toBeNull();

    el.setAttribute("aria-description", "External docs");
    el.href = "/docs";
    await el.updateComplete;
    const a = el.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
    expect(a.tagName).toBe("A");
    expect(a.getAttribute("aria-describedby")).toBe("btn-desc");
    expect(el.shadowRoot!.getElementById("btn-desc")!.textContent).toBe("External docs");

    el.removeAttribute("aria-description");
    await el.updateComplete;
    expect(a.hasAttribute("aria-describedby")).toBe(false);
    expect(el.shadowRoot!.getElementById("btn-desc")).toBeNull();
  });

  it("sets forced-color-adjust: none on selected buttons under forced-colors: active", () => {
    const rawStyles = lustrousButtonStyles.map((s) => s.cssText).join("\n").toLowerCase();
    expect(rawStyles).toMatch(
      /@media\s*\(forced-colors:\s*active\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\.btn\.selected\s*\{[^}]*forced-color-adjust:\s*none\b/,
    );
  });

  it("flips tonal background inside surface-dim box and respects --lustrous-button-size-m and --lustrous-button-accent-* overrides", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-button id="default-tonal" variant="tonal">Default</lustrous-button>
        <lustrous-box background="surface-dim">
          <lustrous-button id="dim-tonal" variant="tonal">Dim</lustrous-button>
        </lustrous-box>
        <lustrous-button
          id="custom-accent"
          variant="accent"
          style="--lustrous-button-size-m: 52px; --lustrous-button-accent-background: rgb(10, 20, 30); --lustrous-button-accent-foreground: rgb(250, 240, 230);"
        >Custom</lustrous-button>
        <lustrous-button
          id="custom-accent-muted"
          variant="accent"
          muted
          style="--lustrous-button-accent-muted-foreground: rgb(180, 190, 200);"
        >Muted</lustrous-button>
      </div>
    `);
    const defaultTonal = wrap.querySelector<LustrousButton>("#default-tonal")!;
    const dimTonal = wrap.querySelector<LustrousButton>("#dim-tonal")!;
    const customAccent = wrap.querySelector<LustrousButton>("#custom-accent")!;
    const customAccentMuted = wrap.querySelector<LustrousButton>("#custom-accent-muted")!;
    await Promise.all([
      defaultTonal.updateComplete,
      dimTonal.updateComplete,
      customAccent.updateComplete,
      customAccentMuted.updateComplete,
    ]);

    expect(css(defaultTonal.shadowRoot!.querySelector("[part=button]")!, "background-color")).toBe("rgb(226, 232, 240)");
    expect(css(dimTonal.shadowRoot!.querySelector("[part=button]")!, "background-color")).toBe("rgb(255, 255, 255)");

    const accentBtn = customAccent.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
    expect(css(accentBtn, "height")).toBe("52px");
    expect(css(accentBtn, "background-color")).toBe("rgb(10, 20, 30)");
    expect(css(accentBtn, "color")).toBe("rgb(250, 240, 230)");

    const mutedBtn = customAccentMuted.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
    expect(css(mutedBtn, "color")).toBe("rgb(180, 190, 200)");
  });

  it("uses --lustrous-focus-ring-color on default accent and primary buttons in light and dark themes and Highlight in forced-colors", async () => {
    try {
      const wrap = await fixture<HTMLElement>(`
        <div style="padding: 24px">
          <button id="before" type="button">Before</button>
          <lustrous-button id="accent">Deploy</lustrous-button>
          <lustrous-button id="primary" variant="primary">Save</lustrous-button>
        </div>
      `);
      const before = wrap.querySelector<HTMLButtonElement>("#before")!;
      const accent = wrap.querySelector<LustrousButton>("#accent")!;
      const primary = wrap.querySelector<LustrousButton>("#primary")!;
      const probe = document.createElement("div");
      probe.style.color = "var(--lustrous-color-on-surface)";
      wrap.append(probe);

      for (const theme of ["light", "dark"] as const) {
        setLustrousTheme(theme);
        const expectedColor = css(probe, "color");

        before.focus();
        await userEvent.tab();
        const accentInner = accent.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
        expect(accent.shadowRoot!.activeElement).toBe(accentInner);
        expect(css(accentInner, "outline-style")).toBe("solid");
        expect(css(accentInner, "outline-color")).toBe(expectedColor);

        await userEvent.tab();
        const primaryInner = primary.shadowRoot!.querySelector<HTMLElement>("[part=button]")!;
        expect(primary.shadowRoot!.activeElement).toBe(primaryInner);
        expect(css(primaryInner, "outline-style")).toBe("solid");
        expect(css(primaryInner, "outline-color")).toBe(expectedColor);
      }

      const rawStyles = lustrousButtonStyles.map((s) => s.cssText).join("\n").toLowerCase();
      expect(rawStyles).toMatch(/@media\s*\(forced-colors:\s*active\)\s*\{[^}]*\.focus-ring:focus-visible\s*\{[^}]*outline-color:\s*highlight/);
    } finally {
      document.documentElement.removeAttribute("data-theme");
    }
  });
});
