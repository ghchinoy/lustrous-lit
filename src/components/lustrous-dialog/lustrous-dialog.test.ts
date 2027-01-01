import { beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import "../lustrous-banner/lustrous-banner.js";
import type { LustrousBanner } from "../lustrous-banner/lustrous-banner.js";
import "../lustrous-prose-text/lustrous-prose-text.js";
import "../lustrous-split-button/lustrous-split-button.js";
import type { LustrousSplitButton } from "../lustrous-split-button/lustrous-split-button.js";
import "../lustrous-tooltip/lustrous-tooltip.js";
import type { LustrousDialog } from "./lustrous-dialog.js";
import "./lustrous-dialog.js";

const card = (el: LustrousDialog) => el.shadowRoot!.querySelector<HTMLElement>("[part=card]")!;
const buttons = (el: LustrousDialog) => [...el.shadowRoot!.querySelectorAll("lustrous-button")];

describe("lustrous-dialog", () => {
  beforeEach(async () => {
    await setViewport(1200, 800);
  });

  it("renders inline as a labelled dialog with s | m | l sizes", async () => {
    const el = await fixture<LustrousDialog>(
      `<lustrous-dialog heading="Rename" primary-action="Save" secondary-action="Cancel">Body</lustrous-dialog>`,
    );
    const c = card(el);
    expect(c.getAttribute("role")).toBe("dialog");
    expect(el.shadowRoot!.getElementById(c.getAttribute("aria-labelledby")!)!.textContent).toBe("Rename");
    expect(css(c, "width")).toBe("420px");

    el.size = "s";
    await el.updateComplete;
    expect(css(c, "width")).toBe("320px");

    el.size = "l";
    await el.updateComplete;
    expect(css(c, "width")).toBe("560px");
  });

  it("opens from slot='trigger' in modal mode, fires cancelable lustrous-action, and ignores nested tooltip toggles", async () => {
    const el = await fixture<LustrousDialog>(
      `<lustrous-dialog modal heading="Delete?" primary-action="Delete" secondary-action="Cancel"><button slot="trigger">Open</button><lustrous-tooltip content="Help"><button>?</button></lustrous-tooltip></lustrous-dialog>`,
    );
    await userEvent.click(el.querySelector('button[slot="trigger"]')!);
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Nested tooltip toggle does not close the dialog.
    const tip = el.querySelector<HTMLElement & { open: boolean; updateComplete: Promise<boolean> }>("lustrous-tooltip")!;
    tip.open = true;
    await tip.updateComplete;
    tip.open = false;
    await tip.updateComplete;
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Canceling lustrous-action keeps modal open.
    const onAction = vi.fn();
    el.addEventListener("lustrous-action", (e) => {
      onAction(e.detail.action);
      if (e.detail.action === "primary") e.preventDefault();
    });
    const [cancelBtn, deleteBtn] = buttons(el);
    deleteBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    cancelBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(onAction.mock.calls.map((c) => c[0])).toEqual(["primary", "secondary"]);
    expect(el.open).toBe(false);
  });

  it("renders a dismissible close button defaulting to getLustrousLabels().close and respecting close-disabled", async () => {
    const el = await fixture<LustrousDialog>(`<lustrous-dialog modal open dismissible heading="Details">Body</lustrous-dialog>`);
    await el.updateComplete;
    const closeBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=close-button]")!;
    expect(closeBtn.getAttribute("aria-label")).toBe("Close");

    const reasons: string[] = [];
    el.addEventListener(
      "lustrous-close-request",
      (e) => {
        reasons.push(e.detail.reason);
        e.preventDefault();
      },
      { once: true },
    );

    closeBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(reasons).toEqual(["dismiss"]);
    expect(el.open).toBe(true);

    el.closeDisabled = true;
    await el.updateComplete;
    expect(closeBtn.disabled).toBe(true);
    el.open = false;
    await el.updateComplete;
  });

  it("supports mobile-drawer at <=768px, scrim-blur, and focus-heading", async () => {
    await setViewport(1200, 800);
    const el = await fixture<LustrousDialog>(
      `<lustrous-dialog modal open mobile-drawer scrim-blur focus-heading heading="Mobile Settings" primary-action="Done">Body</lustrous-dialog>`,
    );
    await el.updateComplete;
    const modal = el.shadowRoot!.querySelector("lustrous-modal")!;
    expect(modal).not.toBeNull();
    expect(modal.hasAttribute("scrim-blur")).toBe(true);
    expect(el.headingElement).not.toBeNull();
    expect(el.headingElement!.getAttribute("tabindex")).toBe("-1");
    expect(el.shadowRoot!.activeElement).toBe(el.headingElement);

    await setViewport(400, 800);
    await expect.poll(() => el.shadowRoot!.querySelector("lustrous-bottom-sheet")).not.toBeNull();
    expect(el.shadowRoot!.querySelector("lustrous-bottom-sheet")!.getAttribute("default-snap-point")).toBe("1");
    el.open = false;
    await el.updateComplete;
    await setViewport(1200, 800);
  });

  it("omits header when heading, heading slot, and dismissible are absent, and aligns close-only header to flex-end", async () => {
    const bare = await fixture<LustrousDialog>(
      `<lustrous-dialog aria-label="Confirm action" primary-action="Continue">Body only</lustrous-dialog>`,
    );
    await bare.updateComplete;
    const bareCard = card(bare);
    expect(bare.shadowRoot!.querySelector(".heading")).toBeNull();
    expect(bare.shadowRoot!.querySelector("h2")).toBeNull();
    expect(bareCard.classList.contains("no-header")).toBe(true);
    expect(bareCard.hasAttribute("aria-labelledby")).toBe(false);
    expect(bareCard.getAttribute("aria-label")).toBe("Confirm action");
    expect(css(bare.shadowRoot!.querySelector("[part=body]")!, "padding-top")).toBe("24px");

    const closeOnly = await fixture<LustrousDialog>(
      `<lustrous-dialog aria-label="Notice" dismissible>Body</lustrous-dialog>`,
    );
    await closeOnly.updateComplete;
    const hdr = closeOnly.shadowRoot!.querySelector<HTMLElement>(".heading")!;
    expect(hdr.classList.contains("close-only")).toBe(true);
    expect(["flex-end", "flow-end"]).toContain(css(hdr, "justify-content"));
    expect(closeOnly.shadowRoot!.querySelector("h2")).toBeNull();
    expect(card(closeOnly).hasAttribute("aria-labelledby")).toBe(false);

    const slotted = document.createElement("span");
    slotted.slot = "heading";
    slotted.textContent = "Dynamic title";
    bare.append(slotted);
    await expect.poll(() => bare.shadowRoot!.querySelector("h2")).not.toBeNull();
    expect(card(bare).getAttribute("aria-labelledby")).toBe("heading");
  });

  it("isolates RTL slotted prose heading inside lustrous-prose-direction-scope without flipping dialog header chrome", async () => {
    const el = await fixture<LustrousDialog>(`
      <lustrous-dialog dismissible>
        <lustrous-prose-text slot="heading">מחיקת שיחה זו לצמיתות מהחשבון</lustrous-prose-text>
        English body content.
      </lustrous-dialog>
    `);
    await el.updateComplete;
    const h2 = el.shadowRoot!.querySelector<HTMLHeadingElement>("h2")!;
    const headingRow = el.shadowRoot!.querySelector<HTMLElement>(".heading")!;
    await expect.poll(() => h2.getAttribute("dir")).toBe("rtl");
    expect(css(headingRow, "direction")).toBe("ltr");
  });

  it("forwards dialog-role, finalFocus, re-dispatches lustrous-open-change-complete, and supports primary/secondary-aria-disabled", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <button id="after">After</button>
        <lustrous-dialog
          modal
          dialog-role="alertdialog"
          aria-label="Warning"
          primary-action="Confirm"
          secondary-action="Back"
          primary-aria-disabled
          secondary-aria-disabled
        >
          Are you sure?
        </lustrous-dialog>
      </div>
    `);
    const el = wrap.querySelector<LustrousDialog>("lustrous-dialog")!;
    const after = wrap.querySelector<HTMLButtonElement>("#after")!;
    el.finalFocus = after;
    const completed: boolean[] = [];
    el.addEventListener("lustrous-open-change-complete", (e) => {
      if (e.target === el) completed.push(e.detail.open);
    });
    el.open = true;
    await el.updateComplete;
    const innerModal = el.shadowRoot!.querySelector("lustrous-modal")!;
    await innerModal.updateComplete;
    const innerDialog = innerModal.shadowRoot!.querySelector("dialog")!;
    expect(innerDialog.getAttribute("role")).toBe("alertdialog");
    expect(innerDialog.getAttribute("aria-label")).toBe("Warning");

    const [secondary, primary] = buttons(el);
    expect(primary.getAttribute("aria-disabled")).toBe("true");
    expect(secondary.getAttribute("aria-disabled")).toBe("true");
    expect(primary.shadowRoot!.querySelector("button")!.getAttribute("aria-disabled")).toBe("true");

    const actions: string[] = [];
    el.addEventListener("lustrous-action", (e) => actions.push(e.detail.action));
    primary.shadowRoot!.querySelector("button")!.click();
    secondary.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(actions).toEqual(["primary", "secondary"]);
    expect(el.open).toBe(true);

    await expect.poll(() => completed).toEqual([true]);
    el.open = false;
    await el.updateComplete;
    await expect.poll(() => completed).toEqual([true, false]);
    expect(document.activeElement).toBe(after);

    const inlineAlert = await fixture<LustrousDialog>(`<lustrous-dialog dialog-role="alertdialog" heading="Alert">Text</lustrous-dialog>`);
    expect(card(inlineAlert).getAttribute("role")).toBe("alertdialog");
  });

  it("renders slot='header-banner' above h2 in inline, modal, and mobile-drawer layouts without leaking into h2", async () => {
    const el = await fixture<LustrousDialog>(`
      <lustrous-dialog heading="Connect service" primary-action="Allow" secondary-action="Cancel" dismissible>
        <div slot="header-banner" id="lockup"><img alt="Partner logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" /></div>
        Review permissions before continuing.
      </lustrous-dialog>
    `);
    await el.updateComplete;
    const stack = el.shadowRoot!.querySelector<HTMLElement>(".header-stack")!;
    const bannerWrap = el.shadowRoot!.querySelector<HTMLElement>("[part=header-banner]")!;
    const h2 = el.shadowRoot!.querySelector<HTMLHeadingElement>("h2")!;
    const headingRow = el.shadowRoot!.querySelector<HTMLElement>(".heading")!;
    expect(stack).toBeTruthy();
    expect(bannerWrap).toBeTruthy();
    expect(css(stack, "flex-direction")).toBe("column");
    expect(css(stack, "row-gap")).toBe("12px");
    expect(card(el).classList.contains("no-header")).toBe(false);
    expect(bannerWrap.getBoundingClientRect().bottom).toBeLessThanOrEqual(headingRow.getBoundingClientRect().top + 1);
    expect(h2.contains(bannerWrap)).toBe(false);
    expect(h2.textContent).toBe("Connect service");

    // Mobile drawer renders header-banner above title row with 12px gap and zero card padding.
    await setViewport(390, 844);
    try {
      const drawer = await fixture<LustrousDialog>(`
        <lustrous-dialog modal open mobile-drawer heading="Connect service" primary-action="Allow">
          <div slot="header-banner" id="drawer-lockup">Partner lockup</div>
          Review permissions.
        </lustrous-dialog>
      `);
      await drawer.updateComplete;
      const drawerStack = drawer.shadowRoot!.querySelector<HTMLElement>(".drawer-content .header-stack")!;
      expect(drawerStack).toBeTruthy();
      expect(css(drawerStack, "row-gap")).toBe("12px");
      expect(css(drawerStack, "padding-top")).toBe("0px");
      const drawerBanner = drawerStack.querySelector<HTMLElement>("[part=header-banner]")!;
      const drawerH2 = drawerStack.querySelector<HTMLHeadingElement>("h2")!;
      expect(drawerH2.contains(drawerBanner)).toBe(false);
      expect(drawerBanner.getBoundingClientRect().bottom).toBeLessThanOrEqual(drawerH2.getBoundingClientRect().top + 1);
      drawer.open = false;
      await drawer.updateComplete;
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("makes overflowing .body keyboard-focusable and scrollable at 1280x500, switches to .scroller at <=400px, and omits tabindex when non-overflowing", async () => {
    try {
      await setViewport(1280, 500);
      const shortDialog = await fixture<LustrousDialog>(
        `<lustrous-dialog modal open dismissible heading="Short" primary-action="OK"><p>Fits cleanly.</p></lustrous-dialog>`,
      );
      await shortDialog.updateComplete;
      const shortBody = shortDialog.shadowRoot!.querySelector<HTMLElement>("[part=body]")!;
      const shortScroller = shortDialog.shadowRoot!.querySelector<HTMLElement>("[part=scroller]")!;
      expect(shortBody.hasAttribute("tabindex")).toBe(false);
      expect(shortScroller.hasAttribute("tabindex")).toBe(false);
      shortDialog.open = false;
      await shortDialog.updateComplete;

      const longParagraphs = Array.from({ length: 24 }, (_, i) => `<p>Paragraph ${i + 1}: Long scrollable dialog content.</p>`).join("");
      const tallDialog = await fixture<LustrousDialog>(
        `<lustrous-dialog modal open dismissible heading="Terms" primary-action="Accept">${longParagraphs}</lustrous-dialog>`,
      );
      await tallDialog.updateComplete;
      const body = tallDialog.shadowRoot!.querySelector<HTMLElement>("[part=body]")!;
      const scroller = tallDialog.shadowRoot!.querySelector<HTMLElement>("[part=scroller]")!;
      await expect.poll(() => body.getAttribute("tabindex")).toBe("0");
      expect(scroller.hasAttribute("tabindex")).toBe(false);

      // Focus close button then Tab onto .body, verify visible focus ring and keyboard scroll.
      const closeBtn = tallDialog.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
      closeBtn.focus();
      await userEvent.tab();
      expect(tallDialog.shadowRoot!.activeElement).toBe(body);
      expect(css(body, "outline-style")).toBe("solid");
      expect(parseFloat(css(body, "outline-width"))).toBeGreaterThanOrEqual(2);
      expect(parseFloat(css(body, "outline-offset"))).toBeLessThanOrEqual(-2);

      const rules = tallDialog.shadowRoot!.adoptedStyleSheets
        .flatMap((s) => [...s.cssRules].map((r) => r.cssText))
        .join("\n")
        .toLowerCase();
      expect(rules).toContain("forced-colors: active");
      expect(rules).toContain("outline-color: highlight");

      await userEvent.keyboard("{PageDown}");
      await expect.poll(() => body.scrollTop).toBeGreaterThan(0);

      // Below 400px height, .body becomes flex-shrink: 0 and .scroller takes over scrolling.
      await setViewport(1280, 360);
      await expect.poll(() => scroller.getAttribute("tabindex")).toBe("0");
      expect(body.hasAttribute("tabindex")).toBe(false);

      tallDialog.open = false;
      await tallDialog.updateComplete;
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("ignores lustrous-action and lustrous-close-request from slotted children while forwarding cancelable modal Escape close requests", async () => {
    const el = await fixture<LustrousDialog>(`
      <lustrous-dialog modal open dismissible heading="Review changes" primary-action="Save" secondary-action="Cancel">
        <lustrous-banner id="inner-banner" heading="Heads up" primary-action="Retry" dismissible></lustrous-banner>
        <lustrous-split-button id="inner-split"></lustrous-split-button>
      </lustrous-dialog>
    `);
    const banner = el.querySelector<LustrousBanner>("#inner-banner")!;
    const split = el.querySelector<LustrousSplitButton>("#inner-split")!;
    split.actions = [{ label: "Run check" }];
    await Promise.all([el.updateComplete, banner.updateComplete, split.updateComplete]);

    const dialogActions = vi.fn();
    const dialogCloseRequests: string[] = [];
    let preventEscape = true;
    el.addEventListener("lustrous-action", (e) => dialogActions(e.detail.action));
    el.addEventListener("lustrous-close-request", (e) => {
      dialogCloseRequests.push(e.detail.reason);
      if (preventEscape && e.detail.reason === "escape") e.preventDefault();
    });

    // Slotted banner action + close and split-button action do not bubble to dialog.
    banner.shadowRoot!.querySelector<HTMLElement>("lustrous-button")!.shadowRoot!.querySelector("button")!.click();
    banner.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button")!.shadowRoot!.querySelector("button")!.click();
    split.shadowRoot!.querySelector<HTMLButtonElement>("[part=face]")!.click();
    await el.updateComplete;
    expect(dialogActions).not.toHaveBeenCalled();
    expect(dialogCloseRequests).toEqual([]);
    expect(el.open).toBe(true);

    // Escape on the inner modal forwards cancelable lustrous-close-request on <lustrous-dialog>.
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(dialogCloseRequests).toEqual(["escape"]);
    expect(el.open).toBe(true);

    preventEscape = false;
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(dialogCloseRequests).toEqual(["escape", "escape"]);
    expect(el.open).toBe(false);
  });

  it("supports primary/secondary action form submission, actions-layout, and aria-description forwarding", async () => {
    const submitted = vi.fn((e: Event) => e.preventDefault());
    const wrap = await fixture<HTMLElement>(`
      <div>
        <form id="dlg-form"><input name="title" value="Release" /></form>
        <lustrous-dialog
          heading="Publish"
          aria-description="Publishes package to registry"
          actions-layout="split"
          primary-action="Submit"
          primary-action-type="submit"
          primary-action-form="dlg-form"
          secondary-action="Reset"
          secondary-action-type="reset"
          secondary-action-form="dlg-form"
        ></lustrous-dialog>
      </div>
    `);
    const form = wrap.querySelector<HTMLFormElement>("#dlg-form")!;
    form.addEventListener("submit", submitted);
    const dlgEl = wrap.querySelector<LustrousDialog>("lustrous-dialog")!;
    await dlgEl.updateComplete;

    expect(dlgEl.shadowRoot!.querySelector("[part=card]")!.getAttribute("aria-description")).toBe(
      "Publishes package to registry",
    );
    const buttons = [...dlgEl.shadowRoot!.querySelectorAll<HTMLElement>("lustrous-button")];
    const primary = buttons[1]!;
    primary.shadowRoot!.querySelector<HTMLButtonElement>("button")!.click();
    expect(submitted).toHaveBeenCalledTimes(1);
  });
});
