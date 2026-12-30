import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import type { LustrousBottomSheet } from "../lustrous-bottom-sheet/lustrous-bottom-sheet.js";
import type { LustrousPopover } from "./lustrous-popover.js";
import "./lustrous-popover.js";

const panel = (el: LustrousPopover) => el.shadowRoot!.querySelector<HTMLElement>("[part=panel]")!;
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

async function make(attrs = "", inner = "") {
  const wrap = await fixture<HTMLElement>(
    `<div style="padding: 140px"><lustrous-popover heading="Context window" content="Older snapshots are archived." ${attrs}><button id="trig">Info</button>${inner}</lustrous-popover><button id="after">After</button></div>`,
  );
  const el = wrap.querySelector<LustrousPopover>("lustrous-popover")!;
  await el.updateComplete;
  return { el, wrap, btn: wrap.querySelector<HTMLButtonElement>("#trig")! };
}

describe("lustrous-popover", () => {
  it("stays display:none when closed and opens with arrow + square corner alignment", async () => {
    const { el, btn } = await make('side="bottom" align="start"');
    expect(css(panel(el), "display")).toBe("none");

    await userEvent.click(btn);
    await el.updateComplete;
    await tick(30);
    panel(el).getAnimations().forEach((a) => a.finish());

    expect(panel(el).matches(":popover-open")).toBe(true);
    expect(panel(el).dataset.corner).toBe("top-left");
    expect(css(panel(el), "border-top-left-radius")).toBe("0px");
    expect(panel(el).querySelector("svg.arrow.corner")).toBeTruthy();

    // arrow="false" removes the SVG arrow and restores flat rounded corners.
    el.arrow = false;
    await el.updateComplete;
    expect(panel(el).querySelector("svg.arrow")).toBeNull();
    expect(panel(el).dataset.corner).toBeUndefined();
    expect(css(panel(el), "border-top-left-radius")).not.toBe("0px");
  });

  it("supports size presets (s | m | l) and cancelable lustrous-action events", async () => {
    const { el } = await make('open size="m" primary-action="Apply" secondary-action="Reset"');
    await tick(30);
    expect(css(panel(el), "width")).toBe("320px");

    const actions: string[] = [];
    el.addEventListener("lustrous-action", (e) => {
      actions.push(e.detail.action);
      if (e.detail.action === "secondary") e.preventDefault();
    });

    const [reset, apply] = [...el.shadowRoot!.querySelectorAll("lustrous-button")];
    reset.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(el.open).toBe(true);

    apply.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(actions).toEqual(["secondary", "primary"]);
    expect(el.open).toBe(false);
  });

  it("opens on hover when open-on-hover is set without stealing focus", async () => {
    const { el, btn } = await make('open-on-hover delay="0"', '<a slot="content" href="#more">Details</a>');
    await userEvent.hover(btn);
    await expect.poll(() => el.open).toBe(true);
    expect(document.activeElement).not.toBe(el.querySelector("a"));
  });

  it("adds a close icon button, traps focus, and marks outside siblings inert when close-label is set", async () => {
    const { el, wrap, btn } = await make('close-label="Close popover"', '<a slot="content" href="#x">Learn more</a>');
    const outside = wrap.querySelector<HTMLButtonElement>("#after")!;

    await userEvent.click(btn);
    await el.updateComplete;

    expect(el.open).toBe(true);
    expect(panel(el).getAttribute("aria-modal")).toBe("true");
    expect(outside.inert).toBe(true);
    expect(page.getByRole("button", { name: "After" }).elements()).toHaveLength(0);

    const closeBtn = el.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
    expect(closeBtn).toBeTruthy();
    expect(document.activeElement).toBe(el.querySelector("a"));

    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(closeBtn);
    await userEvent.tab();
    expect(document.activeElement).toBe(el.querySelector("a"));

    closeBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(outside.inert).toBe(false);
    expect(document.activeElement).toBe(btn);
  });

  it("renders as lustrous-bottom-sheet at <= 768px when mobile-drawer is set", async () => {
    try {
      await setViewport(390, 844);
      const { el, btn } = await make("mobile-drawer", '<a slot="content" href="#d">Details</a>');
      expect(el.shadowRoot!.querySelector("lustrous-bottom-sheet")).toBeNull();
      await userEvent.click(btn);
      await el.updateComplete;
      await tick(30);

      expect(el.open).toBe(true);
      expect(panel(el).matches(":popover-open")).toBe(false);
      const sheet = el.shadowRoot!.querySelector<LustrousBottomSheet>("lustrous-bottom-sheet")!;
      expect(sheet).toBeTruthy();
      await sheet.updateComplete;
      expect(sheet.open).toBe(true);

      const onToggle = vi.fn();
      el.addEventListener("lustrous-toggle", (e) => onToggle(e.detail.open));
      await userEvent.keyboard("{Escape}");
      await sheet.updateComplete;
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(onToggle).toHaveBeenCalledWith(false);
      await expect.poll(() => el.shadowRoot!.querySelector("lustrous-bottom-sheet"), { timeout: 1500 }).toBeNull();
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("exempts [data-lustrous-snackbar-viewport], <lustrous-snackbar>, and their ancestors across Shadow DOM during modal lock", async () => {
    await import("../lustrous-snackbar/lustrous-snackbar.js");
    const shadowTag = "test-snackbar-shadow-host";
    if (!customElements.get(shadowTag)) {
      customElements.define(
        shadowTag,
        class extends HTMLElement {
          constructor() {
            super();
            const root = this.attachShadow({ mode: "open" });
            root.innerHTML = `<div id="shadow-peer"><button>Shadow peer</button></div><div id="shadow-snack-wrap"><lustrous-snackbar id="shadow-sb"></lustrous-snackbar></div>`;
          }
        },
      );
    }

    const wrap = await fixture<HTMLElement>(`
      <div>
        <div id="layout">
          <main id="outside-main"><button id="outside-btn">Outside</button></main>
          <div id="snack-ancestor">
            <lustrous-snackbar id="sb"></lustrous-snackbar>
          </div>
          <div id="custom-snack-ancestor">
            <div data-lustrous-snackbar-viewport id="custom-vp"><button id="toast-action">Undo</button></div>
          </div>
          <div id="shadow-host-ancestor">
            <test-snackbar-shadow-host id="shadow-host"></test-snackbar-shadow-host>
          </div>
        </div>
        <lustrous-popover id="modal-pop" close-label="Close" heading="Settings">
          <button id="pop-trigger">Settings</button>
          <div slot="content"><button id="inside-btn">Save</button></div>
        </lustrous-popover>
      </div>
    `);

    const pop = wrap.querySelector<LustrousPopover>("#modal-pop")!;
    const layout = wrap.querySelector<HTMLElement>("#layout")!;
    const outsideMain = wrap.querySelector<HTMLElement>("#outside-main")!;
    const snackAncestor = wrap.querySelector<HTMLElement>("#snack-ancestor")!;
    const sb = wrap.querySelector<HTMLElement>("#sb")!;
    const customAncestor = wrap.querySelector<HTMLElement>("#custom-snack-ancestor")!;
    const customVp = wrap.querySelector<HTMLElement>("#custom-vp")!;
    const shadowHostAncestor = wrap.querySelector<HTMLElement>("#shadow-host-ancestor")!;
    const shadowHost = wrap.querySelector<HTMLElement>("#shadow-host")!;
    const shadowPeer = shadowHost.shadowRoot!.querySelector<HTMLElement>("#shadow-peer")!;
    const shadowSnackWrap = shadowHost.shadowRoot!.querySelector<HTMLElement>("#shadow-snack-wrap")!;
    const shadowSb = shadowHost.shadowRoot!.querySelector<HTMLElement>("#shadow-sb")!;

    pop.open = true;
    await pop.updateComplete;

    // Non-snackbar outside peers (both light DOM and inside the shadow host) are locked.
    expect(outsideMain.inert).toBe(true);
    expect(outsideMain.getAttribute("aria-hidden")).toBe("true");
    expect(shadowPeer.inert).toBe(true);
    expect(shadowPeer.getAttribute("aria-hidden")).toBe("true");

    // Snackbar viewports, <lustrous-snackbar> elements, and all their ancestors remain interactive.
    for (const liveEl of [
      layout,
      snackAncestor,
      sb,
      customAncestor,
      customVp,
      shadowHostAncestor,
      shadowHost,
      shadowSnackWrap,
      shadowSb,
    ]) {
      expect(liveEl.inert).toBe(false);
      expect(liveEl.getAttribute("aria-hidden")).toBeNull();
    }

    // Closing restores locked outside peers cleanly.
    pop.open = false;
    await pop.updateComplete;
    expect(outsideMain.inert).toBe(false);
    expect(outsideMain.getAttribute("aria-hidden")).toBeNull();
    expect(shadowPeer.inert).toBe(false);
    expect(shadowPeer.getAttribute("aria-hidden")).toBeNull();
  });

  it("avoids querySelectorAll('*') scans during modal open with shadow hosts and nested snackbars", async () => {
    await import("../lustrous-snackbar/lustrous-snackbar.js");
    const hostTag = "test-modal-perf-shadow-host";
    if (!customElements.get(hostTag)) {
      customElements.define(
        hostTag,
        class extends HTMLElement {
          constructor() {
            super();
            const root = this.attachShadow({ mode: "open" });
            root.innerHTML = `<div class="peer"><button>Host peer</button></div><slot></slot>`;
          }
        },
      );
    }

    const nestedTag = "test-modal-perf-nested-host";
    if (!customElements.get(nestedTag)) {
      customElements.define(
        nestedTag,
        class extends HTMLElement {
          constructor() {
            super();
            this.attachShadow({ mode: "open" });
          }
        },
      );
    }

    const wrap = await fixture<HTMLElement>(`
      <div>
        <div id="hosts">
          <test-modal-perf-shadow-host class="plain-host"></test-modal-perf-shadow-host>
          <test-modal-perf-shadow-host class="plain-host"></test-modal-perf-shadow-host>
          <test-modal-perf-shadow-host class="plain-host"></test-modal-perf-shadow-host>
          <test-modal-perf-nested-host id="nest-1"></test-modal-perf-nested-host>
        </div>
        <lustrous-popover id="modal-pop" close-label="Close" heading="Settings">
          <button id="pop-trigger">Settings</button>
          <div slot="content"><button id="inside-btn">Save</button></div>
        </lustrous-popover>
      </div>
    `);

    const nest1 = wrap.querySelector<HTMLElement>("#nest-1")!;
    const nest1Peer = document.createElement("div");
    nest1Peer.id = "nest-1-peer";
    const nest2 = document.createElement(nestedTag);
    nest1.shadowRoot!.append(nest1Peer, nest2);

    const nest2Peer = document.createElement("div");
    nest2Peer.id = "nest-2-peer";
    const nestedSnackbar = document.createElement("lustrous-snackbar");
    nest2.shadowRoot!.append(nest2Peer, nestedSnackbar);

    const pop = wrap.querySelector<LustrousPopover>("#modal-pop")!;
    const plainHosts = [...wrap.querySelectorAll<HTMLElement>(".plain-host")];

    const elQsaSpy = vi.spyOn(Element.prototype, "querySelectorAll");
    const srQsaSpy = vi.spyOn(ShadowRoot.prototype, "querySelectorAll");

    try {
      pop.open = true;
      await pop.updateComplete;

      const starCalls = [
        ...elQsaSpy.mock.calls.filter(([selector]) => selector === "*"),
        ...srQsaSpy.mock.calls.filter(([selector]) => selector === "*"),
      ];
      expect(starCalls).toHaveLength(0);

      for (const host of plainHosts) {
        expect(host.inert).toBe(true);
        expect(host.getAttribute("aria-hidden")).toBe("true");
      }
      expect(nest1Peer.inert).toBe(true);
      expect(nest2Peer.inert).toBe(true);

      for (const liveEl of [nest1, nest2, nestedSnackbar]) {
        expect(liveEl.inert).toBe(false);
        expect(liveEl.getAttribute("aria-hidden")).toBeNull();
      }

      pop.open = false;
      await pop.updateComplete;

      // Disconnecting the nested snackbar unregisters it so its ancestor container locks cleanly.
      const hosts = wrap.querySelector<HTMLElement>("#hosts")!;
      nestedSnackbar.remove();
      elQsaSpy.mockClear();
      srQsaSpy.mockClear();

      pop.open = true;
      await pop.updateComplete;

      const starCallsAfterRemove = [
        ...elQsaSpy.mock.calls.filter(([selector]) => selector === "*"),
        ...srQsaSpy.mock.calls.filter(([selector]) => selector === "*"),
      ];
      expect(starCallsAfterRemove).toHaveLength(0);
      expect(hosts.inert).toBe(true);
      expect(hosts.getAttribute("aria-hidden")).toBe("true");

      pop.open = false;
      await pop.updateComplete;
      expect(hosts.inert).toBe(false);
      expect(hosts.getAttribute("aria-hidden")).toBeNull();
    } finally {
      elQsaSpy.mockRestore();
      srQsaSpy.mockRestore();
    }
  });

  it("renders a passive coachmark when interactive=false without dialog semantics, focus capture, modal lock, or pointer interception", async () => {
    const { el, wrap, btn } = await make('interactive="false" close-label="Close"');
    const outside = wrap.querySelector<HTMLButtonElement>("#after")!;
    const outsideClick = vi.fn();
    outside.addEventListener("click", outsideClick);
    expect(el.interactive).toBe(false);
    expect(el.getAttribute("interactive")).toBe("false");
    expect(btn.hasAttribute("aria-haspopup")).toBe(false);

    btn.focus();
    el.open = true;
    await el.updateComplete;
    await tick(30);

    const p = panel(el);
    expect(p.matches(":popover-open")).toBe(true);
    expect(p.popover).toBe("manual");
    expect(p.classList.contains("non-interactive")).toBe(true);
    expect(css(p, "pointer-events")).toBe("none");
    expect(p.inert).toBe(true);
    expect(p.hasAttribute("role")).toBe(false);
    expect(p.hasAttribute("tabindex")).toBe(false);
    expect(p.hasAttribute("aria-label")).toBe(false);
    expect(p.hasAttribute("aria-labelledby")).toBe(false);
    expect(p.hasAttribute("aria-modal")).toBe(false);
    expect(p.getAttribute("aria-hidden")).toBe("true");
    expect(el.shadowRoot!.querySelector("[part=close-button]")).toBeNull();
    expect(outside.inert).toBe(false);
    expect(document.activeElement).toBe(btn);

    // Clicking outside activates the target control and dismisses the passive coachmark without stealing focus back.
    await userEvent.click(outside);
    await el.updateComplete;
    expect(outsideClick).toHaveBeenCalledTimes(1);
    expect(el.open).toBe(false);
    expect(document.activeElement).not.toBe(btn);
  });

  it("stays open and syncs popover mode, inert, close button, and modal lock when interactive toggles live while open", async () => {
    // Auto <-> manual popover transition (non-modal popover without close-label).
    const nonModal = await make("");
    const nonModalPanel = panel(nonModal.el);
    nonModal.el.open = true;
    await nonModal.el.updateComplete;
    await tick(40);
    expect(nonModalPanel.matches(":popover-open")).toBe(true);
    expect(nonModalPanel.popover).toBe("auto");

    nonModal.el.interactive = false;
    await nonModal.el.updateComplete;
    await tick(40);
    expect(nonModal.el.open).toBe(true);
    expect(nonModalPanel.matches(":popover-open")).toBe(true);
    expect(nonModalPanel.popover).toBe("manual");
    expect(nonModalPanel.inert).toBe(true);

    nonModal.el.interactive = true;
    await nonModal.el.updateComplete;
    await tick(40);
    expect(nonModal.el.open).toBe(true);
    expect(nonModalPanel.matches(":popover-open")).toBe(true);
    expect(nonModalPanel.popover).toBe("auto");
    expect(nonModalPanel.inert).toBe(false);
    nonModal.el.hide();
    await nonModal.el.updateComplete;

    // Modal popover with close-label toggling interactive live.
    const { el, wrap } = await make('close-label="Close"');
    const outside = wrap.querySelector<HTMLButtonElement>("#after")!;
    const p = panel(el);

    el.open = true;
    await el.updateComplete;
    await tick(40);
    expect(el.open).toBe(true);
    expect(p.matches(":popover-open")).toBe(true);
    expect(p.inert).toBe(false);
    expect(outside.inert).toBe(true);
    expect(el.shadowRoot!.querySelector("[part=close-button]")).toBeTruthy();

    el.interactive = false;
    await el.updateComplete;
    await tick(40);
    expect(el.open).toBe(true);
    expect(p.matches(":popover-open")).toBe(true);
    expect(p.popover).toBe("manual");
    expect(p.inert).toBe(true);
    expect(outside.inert).toBe(false);
    expect(el.shadowRoot!.querySelector("[part=close-button]")).toBeNull();

    el.interactive = true;
    await el.updateComplete;
    await tick(40);
    expect(el.open).toBe(true);
    expect(p.matches(":popover-open")).toBe(true);
    expect(p.inert).toBe(false);
    expect(outside.inert).toBe(true);

    const closeBtn = el.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
    expect(closeBtn).toBeTruthy();
    closeBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    await tick(40);
    expect(el.open).toBe(false);
    expect(p.matches(":popover-open")).toBe(false);
    expect(outside.inert).toBe(false);
  });

  it("keeps open-on-hover popover open on pointerleave while keyboard focus is inside, and closes when focus leaves or Escape is pressed", async () => {
    const { el, wrap, btn } = await make(
      'open-on-hover delay="0" close-delay="0"',
      '<a slot="content" id="pop-link" href="#more">Details</a>',
    );
    const link = wrap.querySelector<HTMLAnchorElement>("#pop-link")!;
    const after = wrap.querySelector<HTMLButtonElement>("#after")!;

    await userEvent.hover(btn);
    await expect.poll(() => el.open).toBe(true);

    // Move keyboard focus inside the hover-opened popover, then move pointer away.
    link.focus();
    await userEvent.hover(after);
    await tick(250);
    expect(el.open).toBe(true);

    // Moving focus outside closes the hover-opened popover.
    after.focus();
    await expect.poll(() => el.open).toBe(false);

    // Reopen on hover, focus inside, move pointer away, then press Escape to dismiss.
    await userEvent.hover(btn);
    await expect.poll(() => el.open).toBe(true);
    link.focus();
    await userEvent.hover(after);
    await tick(250);
    expect(el.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => el.open).toBe(false);
  });

  it("makes overflowing .scroll keyboard-focusable and scrollable at 1280x500, omits tabindex when short, and traps Tab/Shift+Tab in modal popovers", async () => {
    try {
      await setViewport(1280, 500);
      // Short non-overflowing popover omits tabindex on .scroll.
      const shortPop = await make('open heading="Short" content="Fits without scrolling."');
      const shortScroll = shortPop.el.shadowRoot!.querySelector<HTMLElement>(".scroll")!;
      await tick(30);
      expect(shortScroll.hasAttribute("tabindex")).toBe(false);
      shortPop.el.open = false;
      await shortPop.el.updateComplete;

      // Tall modal popover with close-label, slotted control, and action button.
      const longLines = Array.from({ length: 24 }, (_, i) => `<p>Detail row ${i + 1} with scrollable popover text.</p>`).join("");
      const { el } = await make(
        'open max-height="220px" close-label="Close details" primary-action="Done"',
        `<div slot="content"><a id="slotted-link" href="#info">Reference</a>${longLines}</div>`,
      );
      await el.updateComplete;
      const scroll = el.shadowRoot!.querySelector<HTMLElement>(".scroll")!;
      await expect.poll(() => scroll.getAttribute("tabindex")).toBe("0");

      const closeBtn = el.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
      const slottedLink = el.querySelector<HTMLAnchorElement>("#slotted-link")!;
      const primaryBtn = el.shadowRoot!.querySelector<HTMLElement>("[part=actions] lustrous-button")!;

      // Initial focus lands on slotted link; Tab cycles: slottedLink -> primaryBtn -> .scroll -> closeBtn -> slottedLink.
      expect(document.activeElement).toBe(slottedLink);

      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(primaryBtn);

      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(scroll);
      expect(css(scroll, "outline-style")).toBe("solid");
      expect(parseFloat(css(scroll, "outline-width"))).toBeGreaterThanOrEqual(2);
      expect(parseFloat(css(scroll, "outline-offset"))).toBeLessThanOrEqual(-2);

      // Keyboard scrolling increases scrollTop above 0.
      await userEvent.keyboard("{PageDown}");
      await expect.poll(() => scroll.scrollTop).toBeGreaterThan(0);

      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(closeBtn);

      await userEvent.tab();
      expect(document.activeElement).toBe(slottedLink);

      // Shift+Tab cycles cleanly in reverse: slottedLink -> closeBtn -> .scroll -> primaryBtn.
      await userEvent.tab({ shift: true });
      expect(el.shadowRoot!.activeElement).toBe(closeBtn);

      await userEvent.tab({ shift: true });
      expect(el.shadowRoot!.activeElement).toBe(scroll);

      await userEvent.tab({ shift: true });
      expect(el.shadowRoot!.activeElement).toBe(primaryBtn);

      el.open = false;
      await el.updateComplete;
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("focuses freshly mounted shadow close/action buttons on modal open and restores trigger focus on Escape, Close click, and Action click", async () => {
    await import("../lustrous-button/lustrous-button.js");
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 140px">
        <lustrous-popover id="slo" heading="SLO Burn-Rate Policy" close-label="Close SLO policy inspector" content="Automated canary halts trigger at 14.4x.">
          <lustrous-button id="slo-trigger" slot="trigger" variant="tonal" size="s">SLO Policy</lustrous-button>
        </lustrous-popover>
        <lustrous-popover id="act" heading="Confirm" close-label="Close" primary-action="Apply" content="Save settings?">
          <lustrous-button id="act-trigger" slot="trigger">Confirm</lustrous-button>
        </lustrous-popover>
      </div>
    `);
    const slo = wrap.querySelector<LustrousPopover>("#slo")!;
    const sloTrigger = wrap.querySelector<HTMLElement>("#slo-trigger")!;
    const act = wrap.querySelector<LustrousPopover>("#act")!;
    const actTrigger = wrap.querySelector<HTMLElement>("#act-trigger")!;
    await Promise.all([slo.updateComplete, act.updateComplete]);

    // 1. Click trigger -> focus lands on newly mounted shadow [part=close-button], never document.body.
    await userEvent.click(sloTrigger);
    await slo.updateComplete;
    const closeBtn = slo.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
    expect(closeBtn).toBeTruthy();
    expect(document.activeElement).toBe(slo);
    expect(slo.shadowRoot!.activeElement).toBe(closeBtn);

    // 2. Press Escape -> modal lock released before focus returns to <lustrous-button slot="trigger">.
    await userEvent.keyboard("{Escape}");
    await slo.updateComplete;
    expect(slo.open).toBe(false);
    expect(document.activeElement).toBe(sloTrigger);

    // 3. Re-open and click [part=close-button] (focus inside panel before render unmounts it) -> restores trigger focus.
    await tick(320);
    await userEvent.click(sloTrigger);
    await slo.updateComplete;
    const closeBtn2 = slo.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
    expect(slo.shadowRoot!.activeElement).toBe(closeBtn2);
    await userEvent.click(closeBtn2);
    await slo.updateComplete;
    expect(slo.open).toBe(false);
    expect(document.activeElement).toBe(sloTrigger);

    // 4. Modal popover with primary-action focuses primary button on open and restores trigger on click.
    await userEvent.click(actTrigger);
    await act.updateComplete;
    const primaryBtn = act.shadowRoot!.querySelector<HTMLElement>("[part=actions] lustrous-button")!;
    expect(act.shadowRoot!.activeElement).toBe(primaryBtn);
    await userEvent.click(primaryBtn);
    await act.updateComplete;
    expect(act.open).toBe(false);
    expect(document.activeElement).toBe(actTrigger);

    // 5. Lazy-mounted modal popover starting with `open` focuses close button and restores trigger on Escape.
    const lazyWrap = await fixture<HTMLElement>(`
      <div style="padding: 140px">
        <lustrous-popover open heading="Lazy" close-label="Close lazy" content="Opened on mount.">
          <lustrous-button id="lazy-trigger" slot="trigger">Lazy Trigger</lustrous-button>
        </lustrous-popover>
      </div>
    `);
    const lazyPop = lazyWrap.querySelector<LustrousPopover>("lustrous-popover")!;
    const lazyTrigger = lazyWrap.querySelector<HTMLElement>("#lazy-trigger")!;
    await lazyPop.updateComplete;
    const lazyClose = lazyPop.shadowRoot!.querySelector<HTMLElement>("[part=close-button]")!;
    expect(lazyPop.shadowRoot!.activeElement).toBe(lazyClose);
    await userEvent.keyboard("{Escape}");
    await lazyPop.updateComplete;
    expect(lazyPop.open).toBe(false);
    expect(document.activeElement).toBe(lazyTrigger);
  });
});
