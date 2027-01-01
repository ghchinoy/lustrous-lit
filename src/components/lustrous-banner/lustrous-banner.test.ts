import { afterEach, describe, expect, it, vi } from "vitest";
import { css, fixture, setViewport } from "../../test/fixture.js";
import { DEFAULT_LUSTROUS_LABELS, setLustrousLabels } from "../../theme/labels.js";
import { lightColors } from "../../theme/tokens.js";
import "../lustrous-box/lustrous-box.js";
import "./lustrous-banner.js";
import type { LustrousBanner, LustrousBannerActionEvent } from "./lustrous-banner.js";

const banner = (el: LustrousBanner) => el.shadowRoot!.querySelector<HTMLElement>("[part=banner]")!;

afterEach(() => {
  setLustrousLabels(DEFAULT_LUSTROUS_LABELS);
});

describe("lustrous-banner", () => {
  it("renders a named section region in column layout with actions and dismiss button", async () => {
    const el = await fixture<LustrousBanner>(
      `<lustrous-banner heading="Upgrade to Pro" description="Dedicated capacity" icon="bolt" primary-action="Upgrade" secondary-action="Learn more" dismissible></lustrous-banner>`,
    );
    const b = banner(el);
    expect(b.tagName).toBe("SECTION");
    expect(b.getAttribute("aria-label")).toBe("Upgrade to Pro");
    expect(b.classList.contains("column")).toBe(true);
    expect(css(b, "border-top-left-radius")).toBe("20px");
    expect(b.querySelector("[role=heading]")!.getAttribute("aria-level")).toBe("3");
    const [secondary, primary] = [...b.querySelectorAll("lustrous-button")];
    expect(secondary.variant).toBe("on-surface");
    expect(primary.variant).toBe("tonal");
    expect(b.querySelector("lustrous-icon-button")!.getAttribute("aria-label")).toBe("Dismiss");
  });

  it("falls back to getLustrousLabels() for region and dismiss button names", async () => {
    setLustrousLabels({ notificationBanner: "Hinweisbanner", dismiss: "Ausblenden" });
    const el = await fixture<LustrousBanner>(`<lustrous-banner description="Notice" dismissible></lustrous-banner>`);
    const b = banner(el);
    expect(b.getAttribute("aria-label")).toBe("Hinweisbanner");
    expect(b.querySelector("lustrous-icon-button")!.getAttribute("aria-label")).toBe("Ausblenden");
  });

  it("collapses heading-only auto layout to a row and supports inline variant", async () => {
    const el = await fixture<LustrousBanner>(
      `<lustrous-banner variant="inline" heading="Maintenance tonight at 10 PM." icon="info"></lustrous-banner>`,
    );
    expect(banner(el).classList.contains("row")).toBe(true);
    expect(css(banner(el), "box-shadow")).toBe("none");
  });

  it("fires lustrous-action and hides on dismiss unless lustrous-close-request is canceled", async () => {
    const el = await fixture<LustrousBanner>(
      `<lustrous-banner heading="Tip" description="Details" primary-action="OK" dismissible></lustrous-banner>`,
    );
    const onAction = vi.fn();
    el.addEventListener("lustrous-action", ((e: LustrousBannerActionEvent) => onAction(e.detail.action)) as EventListener);
    banner(el).querySelector("lustrous-button")!.shadowRoot!.querySelector("button")!.click();
    expect(onAction).toHaveBeenCalledWith("primary");

    const close = () => banner(el).querySelector("lustrous-icon-button")!.shadowRoot!.querySelector("button")!.click();
    el.addEventListener("lustrous-close-request", (e) => e.preventDefault(), { once: true });
    close();
    expect(el.hidden).toBe(false);
    close();
    expect(el.hidden).toBe(true);
    expect(css(el, "display")).toBe("none");
  });

  it("renders trailing badge and respects image-border-radius", async () => {
    const el = await fixture<LustrousBanner>(
      `<lustrous-banner variant="inline" heading="Directory sync" description="Connect it." badge="Paused" media-placement="inline-title" image-url="data:image/gif;base64,R0lGODlhAQABAAAAACw=" image-alt="Logo" image-size="20" image-border-radius="none"></lustrous-banner>`,
    );
    const badge = banner(el).querySelector<HTMLElement>(".title-row lustrous-badge")!;
    expect(badge.textContent).toBe("Paused");
    const img = banner(el).querySelector<HTMLElement>(".title-row img")!;
    expect(img.getAttribute("width")).toBe("20");
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(css(img, "border-top-left-radius")).toBe("0px");
    expect(css(img, "object-fit")).toBe("contain");
  });

  it("supports clickable banner surface with unnested heading/dismiss button and lustrous-click event", async () => {
    const el = await fixture<LustrousBanner>(
      `<lustrous-banner clickable dismissible heading="New release notes" description="See what changed in v0.2." icon="rocketLaunch"></lustrous-banner>`,
    );
    const surface = el.shadowRoot!.querySelector<HTMLButtonElement>("[part=surface]")!;
    const close = el.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.close")!;
    const heading = el.shadowRoot!.querySelector<HTMLElement>("#heading")!;
    const desc = el.shadowRoot!.querySelector<HTMLElement>("#description")!;
    expect(surface.tagName).toBe("BUTTON");
    expect(css(surface, "position")).toBe("absolute");
    expect(surface.contains(close)).toBe(false);
    expect(surface.contains(heading)).toBe(false);
    expect(surface.contains(desc)).toBe(false);
    expect(surface.getAttribute("aria-labelledby")).toBe("heading");
    expect(surface.getAttribute("aria-describedby")).toBe("description");
    expect(heading.textContent).toContain("New release notes");
    expect(desc.textContent).toContain("See what changed in v0.2.");

    const onClick = vi.fn();
    el.addEventListener("lustrous-click", onClick);
    surface.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("keeps layout='auto' in row mode when leading-media is slotted and enforces slot > image-url > icon precedence dynamically", async () => {
    const el = await fixture<LustrousBanner>(
      `<lustrous-banner heading="Preview ready" icon="bolt" image-url="data:image/gif;base64,R0lGODlhAQABAAAAACw=" image-alt="Fallback"><span slot="leading-media" id="custom">M</span></lustrous-banner>`,
    );
    await el.updateComplete;
    expect(banner(el).classList.contains("row")).toBe(true);
    const slot = el.shadowRoot!.querySelector<HTMLSlotElement>('.media slot[name="leading-media"]')!;
    expect(slot).toBeTruthy();
    expect(slot.assignedElements().map((n) => n.id)).toEqual(["custom"]);
    expect(el.shadowRoot!.querySelector(".media img")).toBeNull();
    expect(el.shadowRoot!.querySelector(".media svg")).toBeNull();

    el.querySelector("#custom")!.remove();
    await expect.poll(() => Boolean(el.shadowRoot!.querySelector(".media img"))).toBe(true);
    expect(el.shadowRoot!.querySelector('slot[name="leading-media"][hidden]')).toBeTruthy();

    const next = document.createElement("span");
    next.setAttribute("slot", "leading-media");
    next.id = "custom-2";
    next.textContent = "N";
    el.append(next);
    await expect
      .poll(() => el.shadowRoot!.querySelector<HTMLSlotElement>('.media slot[name="leading-media"]')?.assignedElements()[0]?.id)
      .toBe("custom-2");
    expect(banner(el).classList.contains("row")).toBe(true);
  });

  it("supports primary-action-variant, secondary-action-variant, and action aria-description forwarding", async () => {
    const el = await fixture<LustrousBanner>(`
      <lustrous-banner
        variant="inline"
        heading="Connect account"
        description="Sign in to link your external account."
        primary-action="Continue"
        primary-action-variant="accent"
        primary-action-description="Opens in a new window"
        secondary-action="Learn more"
        secondary-action-variant="tonal"
        secondary-action-description="Opens documentation in a new tab"
      ></lustrous-banner>
    `);
    const [secondary, primary] = [...banner(el).querySelectorAll("lustrous-button")];
    await Promise.all([secondary.updateComplete, primary.updateComplete]);
    expect(secondary.variant).toBe("tonal");
    expect(secondary.size).toBe("m");
    expect(primary.variant).toBe("accent");
    expect(primary.size).toBe("m");
    expect(secondary.getAttribute("aria-description")).toBe("Opens documentation in a new tab");
    expect(primary.getAttribute("aria-description")).toBe("Opens in a new window");

    const secBtn = secondary.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    const priBtn = primary.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    expect(secBtn.getAttribute("aria-describedby")).toBe("btn-desc");
    expect(priBtn.getAttribute("aria-describedby")).toBe("btn-desc");
    expect(secondary.shadowRoot!.getElementById("btn-desc")!.textContent).toBe("Opens documentation in a new tab");
    expect(primary.shadowRoot!.getElementById("btn-desc")!.textContent).toBe("Opens in a new window");

    el.primaryActionDescription = "   ";
    el.secondaryActionDescription = "";
    await el.updateComplete;
    await Promise.all([secondary.updateComplete, primary.updateComplete]);
    expect(primary.hasAttribute("aria-description")).toBe(false);
    expect(secondary.hasAttribute("aria-description")).toBe(false);
    expect(priBtn.hasAttribute("aria-describedby")).toBe(false);
    expect(secBtn.hasAttribute("aria-describedby")).toBe(false);
  });

  it("supports responsive mobile-layout='column', row-alignment='edges', and column action wrapping", async () => {
    await setViewport(1200, 800);
    try {
      const col = await fixture<LustrousBanner>(
        `<lustrous-banner layout="column" heading="Title" description="Body" primary-action="Continue" secondary-action="Cancel"></lustrous-banner>`,
      );
      const colActions = col.shadowRoot!.querySelector<HTMLElement>(".actions")!;
      expect(css(colActions, "flex-wrap")).toBe("wrap");
      expect(css(colActions, "justify-content")).toMatch(/^(flex|flow)-end$/);
      expect(css(colActions, "max-width")).toBe("100%");

      const el = await fixture<LustrousBanner>(
        `<lustrous-banner layout="row" mobile-layout="column" row-alignment="edges" heading="Row title" description="Edge aligned" primary-action="Open" dismissible></lustrous-banner>`,
      );
      const b = banner(el);
      const top = b.querySelector<HTMLElement>(".top")!;
      const actions = b.querySelector<HTMLElement>(".actions")!;
      const close = b.querySelector<HTMLElement>(".close")!;
      expect(css(b, "flex-direction")).toBe("row");
      expect(css(b, "align-items")).toBe("stretch");
      expect(css(b, "column-gap")).toBe("8px");
      expect(css(top, "align-items")).toMatch(/^(flex|flow)-start$/);
      expect(css(actions, "align-self")).toMatch(/^(flex|flow)-end$/);
      expect(css(actions, "flex-wrap")).toBe("nowrap");
      expect(css(close, "align-self")).toMatch(/^(flex|flow)-start$/);

      await setViewport(400, 800);
      await expect.poll(() => css(b, "flex-direction")).toBe("column");
      expect(css(actions, "flex-wrap")).toBe("wrap");
      expect(css(actions, "max-width")).toBe("100%");
      expect(css(close, "position")).toBe("absolute");
    } finally {
      await setViewport(1200, 800);
    }
  });

  it.each(["h2", "h3", "h4", "p", "div"] as const)(
    "renders heading as <%s> without role='heading' when title-as is set",
    async (tag) => {
      const el = await fixture<LustrousBanner>(`<lustrous-banner heading="Notice" title-as="${tag}"></lustrous-banner>`);
      const heading = el.shadowRoot!.querySelector<HTMLElement>("#heading")!;
      expect(heading.tagName.toLowerCase()).toBe(tag);
      expect(heading.hasAttribute("role")).toBe(false);
      expect(heading.hasAttribute("aria-level")).toBe(false);
      expect(css(heading, "margin-top")).toBe("0px");
      expect(css(heading, "margin-bottom")).toBe("0px");
    },
  );

  it("propagates --lustrous-surface-control for overlay vs tinted and clickable banners", async () => {
    const root = await fixture<HTMLElement>(`
      <lustrous-box background="surface-dim">
        <lustrous-banner id="overlay" variant="overlay" heading="Overlay">
          <lustrous-button id="overlay-tonal" variant="tonal">Action</lustrous-button>
        </lustrous-banner>
        <lustrous-banner id="overlay-click" variant="overlay" clickable heading="Clickable Overlay"></lustrous-banner>
        <lustrous-banner id="inline" variant="inline" heading="Inline">
          <lustrous-button id="inline-tonal" variant="tonal">Action</lustrous-button>
        </lustrous-banner>
        <lustrous-banner id="info" variant="info" heading="Info"></lustrous-banner>
        <lustrous-banner id="positive" variant="positive" heading="Positive"></lustrous-banner>
        <lustrous-banner id="warning" variant="warning" heading="Warning"></lustrous-banner>
        <lustrous-banner id="error" variant="error" heading="Error"></lustrous-banner>
      </lustrous-box>
    `);
    const overlay = root.querySelector<LustrousBanner>("#overlay")!;
    const overlayClick = root.querySelector<LustrousBanner>("#overlay-click")!;
    const overlayTonal = root.querySelector<HTMLElement>("#overlay-tonal")!;
    const inlineTonal = root.querySelector<HTMLElement>("#inline-tonal")!;
    await Promise.all([overlay.updateComplete, overlayClick.updateComplete]);

    expect(css(banner(overlay), "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);
    expect(css(overlayTonal, "--lustrous-surface-control")).toBe(lightColors["surface-container-high"]);
    expect(css(overlayTonal.shadowRoot!.querySelector("[part=button]")!, "background-color")).toBe(
      "rgb(226, 232, 240)",
    );
    expect(css(overlayClick.shadowRoot!.querySelector("[part=surface]")!, "--lustrous-surface-control")).toBe(
      lightColors["surface-container-high"],
    );

    for (const v of ["inline", "info", "positive", "warning", "error"] as const) {
      const el = root.querySelector<LustrousBanner>(`#${v}`)!;
      await el.updateComplete;
      expect(css(banner(el), "--lustrous-surface-control"), v).toBe(lightColors["surface-bright"]);
    }
    expect(css(inlineTonal.shadowRoot!.querySelector("[part=button]")!, "background-color")).toBe("rgb(255, 255, 255)");
  });

  it("supports action link/disabled props (sanitized href + noopener) and custom heading/actions/media slots", async () => {
    const el = await fixture<LustrousBanner>(`
      <lustrous-banner
        heading="Upgrade"
        primary-action="Docs"
        primary-action-href="https://example.com/docs"
        primary-action-target="_blank"
        secondary-action="Disabled"
        secondary-action-disabled
      ></lustrous-banner>
    `);
    await el.updateComplete;
    const buttons = [...el.shadowRoot!.querySelectorAll<HTMLElement>("lustrous-button")];
    const secondaryBtn = buttons[0]!.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    const primaryLink = buttons[1]!.shadowRoot!.querySelector<HTMLAnchorElement>("a")!;
    expect(secondaryBtn.disabled).toBe(true);
    expect(primaryLink.getAttribute("href")).toBe("https://example.com/docs");
    expect(primaryLink.getAttribute("rel")).toContain("noopener");

    const slotted = await fixture<LustrousBanner>(`
      <lustrous-banner>
        <span slot="heading" id="custom-h">Custom Heading</span>
        <span slot="media" id="custom-m">M</span>
        <button slot="actions" id="custom-a">Act</button>
      </lustrous-banner>
    `);
    await slotted.updateComplete;
    expect(slotted.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="heading"]')?.assignedElements()).toHaveLength(1);
    expect(slotted.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="actions"]')?.assignedElements()).toHaveLength(1);
    expect(slotted.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="media"]')?.assignedElements()).toHaveLength(1);
  });
});
