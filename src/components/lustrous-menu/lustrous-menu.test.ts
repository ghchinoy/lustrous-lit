import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import { DEFAULT_LUSTROUS_LABELS, setLustrousLabels } from "../../theme/labels.js";
import { installLustrousTheme, setLustrousTheme } from "../../theme/theme.js";
import { darkColors, platterMaterialDark, platterMaterialLight, platterMaterialLightColors } from "../../theme/tokens.js";
import "../lustrous-badge-indicator/lustrous-badge-indicator.js";
import "../lustrous-button/lustrous-button.js";
import type {
  LustrousMenu,
  LustrousMenuItem,
  LustrousMenuOpenChangeEvent,
  LustrousMenuOpenChangeReason,
  LustrousMenuSubmenuOpenChangeEvent,
} from "./lustrous-menu.js";
import "./lustrous-menu.js";

const root = (el: LustrousMenu) => el.shadowRoot!.querySelector<HTMLElement>(".menu[data-path=root]")!;
const focused = (el: LustrousMenu) => el.shadowRoot!.activeElement as HTMLElement | null;

async function make(items: LustrousMenuItem[]) {
  const el = await fixture<LustrousMenu>(`<lustrous-menu><button slot="trigger">Actions</button></lustrous-menu>`);
  el.items = items;
  await el.updateComplete;
  return { el, trigger: el.querySelector("button")! };
}

describe("lustrous-menu", () => {
  it("opens from the trigger, navigates with arrows/Home/End/Escape, and returns focus on keyboard activation", async () => {
    const onNew = vi.fn();
    const { el, trigger } = await make([
      { type: "header", label: "Document" },
      { type: "action", label: "New file", icon: "add", shortcut: "⌘N", onClick: onNew },
      { type: "action", label: "Disabled", disabled: true },
      { type: "action", label: "Archive", icon: "archive" },
    ]);

    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    await userEvent.click(trigger);
    await el.updateComplete;

    expect(root(el).matches(":popover-open")).toBe(true);
    expect(focused(el)?.textContent).toContain("New file");

    await userEvent.keyboard("{ArrowDown}");
    expect(focused(el)?.textContent).toContain("Archive");

    await userEvent.keyboard("{Home}");
    expect(focused(el)?.textContent).toContain("New file");

    await userEvent.keyboard("{Enter}");
    await el.updateComplete;
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("supports selection, toggle, section, and submenu items with RTL-aware arrow keys", async () => {
    await setViewport(1200, 800);
    const onSelect = vi.fn();
    const onChange = vi.fn();
    const onDark = vi.fn();
    const { el, trigger } = await make([
      { type: "selection", selectionType: "multi", label: "Grid", selected: false, onSelect },
      { type: "toggle", label: "Wrap", checked: true, onChange },
      {
        type: "submenu",
        label: "Theme",
        items: [
          { type: "action", label: "Light" },
          { type: "action", label: "Dark", onClick: onDark },
        ],
      },
    ]);

    await userEvent.click(trigger);
    await el.updateComplete;
    const items = [...root(el).querySelectorAll<HTMLElement>(".item")];
    items[0]!.click();
    items[1]!.click();
    await el.updateComplete;
    expect(onSelect).toHaveBeenCalledWith(true, undefined);
    expect(onChange).toHaveBeenCalledWith(false, undefined);
    expect(el.open).toBe(true);

    items[2]!.focus();
    await userEvent.keyboard("{ArrowRight}");
    await el.updateComplete;
    const sub = el.shadowRoot!.querySelector<HTMLElement>(".menu[data-path='2']")!;
    expect(sub.matches(":popover-open")).toBe(true);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await el.updateComplete;
    expect(onDark).toHaveBeenCalledTimes(1);
    expect(el.open).toBe(false);
  });

  it("supports max-height ('available' or px), width ('max-content' or px), min-width, and item.tooltip", async () => {
    await setViewport(1200, 800);
    const { el, trigger } = await make([
      { type: "action", label: "Offline export", disabled: true, tooltip: "Reconnect to export" },
      { type: "action", label: "Short" },
    ]);
    el.width = 300;
    el.maxHeight = "available";
    await el.updateComplete;

    await userEvent.click(trigger);
    await el.updateComplete;
    root(el).getAnimations().forEach((a) => a.finish());
    expect(css(root(el), "width")).toBe("300px");

    const disabledItem = root(el).querySelector<HTMLElement>(".item")!;
    const tip = el.shadowRoot!.querySelector<HTMLElement & { open: boolean; content: string }>("lustrous-tooltip.item-tip")!;
    await userEvent.hover(disabledItem);
    await expect.poll(() => tip.open).toBe(true);
    expect(tip.content).toBe("Reconnect to export");

    el.minWidth = 320;
    el.width = "max-content";
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    expect(el.getAttribute("min-width")).toBe("320");
    expect(css(root(el), "min-width")).toBe("320px");
    expect(Math.round(root(el).getBoundingClientRect().width)).toBe(320);

    el.minWidth = -20;
    await el.updateComplete;
    await new Promise((r) => requestAnimationFrame(r));
    expect(css(root(el), "min-width")).toBe("240px");
  });

  it("supports action closeOnClick=false, returnFocus, background, trailingContent, and mobile submenu drill-down", async () => {
    const returnTarget = document.createElement("button");
    returnTarget.textContent = "Target";
    document.body.append(returnTarget);

    await setViewport(400, 800);
    setLustrousLabels({ backToMainMenu: "Volver al menú" });
    try {
      const { el, trigger } = await make([
        { type: "action", label: "Stay open", closeOnClick: false, background: "accent-container" },
        {
          type: "toggle",
          label: "Sync",
          checked: true,
          trailingContent: html`<lustrous-badge-indicator></lustrous-badge-indicator>`,
        },
        {
          type: "submenu",
          label: "Export",
          items: [{ type: "action", label: "CSV" }],
        },
      ]);
      el.returnFocus = returnTarget;
      await el.updateComplete;

      await userEvent.click(trigger);
      await el.updateComplete;
      const [stayBtn, toggleBtn, subBtn] = [...root(el).querySelectorAll<HTMLElement>(".item")];
      expect(stayBtn!.getAttribute("data-bg")).toBe("accent-container");
      const trailChildren = [...toggleBtn!.querySelector(".trail")!.children];
      expect(trailChildren[0]!.tagName.toLowerCase()).toBe("lustrous-badge-indicator");
      expect(trailChildren[1]!.tagName.toLowerCase()).toBe("lustrous-switch");

      stayBtn!.click();
      await el.updateComplete;
      expect(el.open).toBe(true);

      subBtn!.click();
      await el.updateComplete;
      const backBtn = root(el).querySelector<HTMLElement>(".mobile-sub-header")!;
      expect(backBtn).not.toBeNull();
      expect(backBtn.textContent).toContain("Export");
      expect(backBtn.querySelector("svg")?.getAttribute("aria-label")).toBe("Volver al menú");
      expect(root(el).textContent).toContain("CSV");

      const csvItem = [...root(el).querySelectorAll<HTMLElement>(".item")].find((n) => n.textContent?.includes("CSV"))!;
      csvItem.click();
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(document.activeElement).toBe(returnTarget);
    } finally {
      returnTarget.remove();
      setLustrousLabels(DEFAULT_LUSTROUS_LABELS);
      await setViewport(1200, 800);
    }
  });

  it("absorbs first pointer click on hover-opened menu and closes on second click", async () => {
    await setViewport(1200, 800);
    const { el, trigger } = await make([{ type: "action", label: "Inspect" }]);
    el.openOnHover = true;
    el.hoverOpenDelay = 0;
    await el.updateComplete;

    trigger.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true }));
    await expect.poll(() => el.open).toBe(true);

    // First pointer click is absorbed; menu stays open
    trigger.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    await el.updateComplete;
    expect(el.open).toBe(true);

    // Second pointer click closes
    trigger.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
    await el.updateComplete;
    expect(el.open).toBe(false);
  });

  it("enforces 44px mobile touch targets with 12px block padding at <=768px", async () => {
    await setViewport(400, 800);
    try {
      const { el, trigger } = await make([{ type: "action", label: "Share", icon: "share" }]);
      await userEvent.click(trigger);
      await el.updateComplete;
      root(el).getAnimations().forEach((a) => a.finish());
      const item = root(el).querySelector<HTMLElement>(".item")!;
      expect(css(item, "min-height")).toBe("44px");
      expect(css(item, "padding-top")).toBe("12px");
      expect(css(item, "padding-bottom")).toBe("12px");
      expect(item.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("supports compact density via attribute and shadow-crossing data-menu-density, beats mobile 44px, and keeps mobile truncation tooltips", async () => {
    await setViewport(400, 800);
    try {
      const outer = await fixture<HTMLElement>(`<div data-menu-density="compact"><div id="inner-host"></div></div>`);
      const shadow = outer.querySelector("#inner-host")!.attachShadow({ mode: "open" });
      const el = document.createElement("lustrous-menu") as LustrousMenu;
      el.innerHTML = `<button slot="trigger">Compact</button>`;
      el.items = [
        { type: "action", label: "A very long compact menu item label that definitely overflows 240px width", icon: "add", badge: "New" },
        { type: "submenu", label: "More", items: [{ type: "action", label: "Child" }] },
      ];
      shadow.append(el);
      await el.updateComplete;
      el.open = true;
      await el.updateComplete;
      const menu = root(el);
      menu.getAnimations().forEach((a) => a.finish());
      expect(menu.classList.contains("compact")).toBe(true);

      const item = menu.querySelector<HTMLElement>(".item")!;
      expect(css(item, "min-height")).toBe("32px");
      expect(css(item, "padding-top")).toBe("4px");
      expect(css(item, "padding-inline-start")).toBe("8px");
      expect(css(item, "border-top-left-radius")).toBe("6px");
      expect(css(item, "column-gap")).toBe("8px");
      expect(item.querySelector(".lead svg")!.getBoundingClientRect().width).toBe(20);
      expect(css(item.querySelector(".label")!, "font-size")).toBe("13px");
      expect(css(item.querySelector(".label")!, "line-height")).toBe("17px");
      const badgeInner = item.querySelector("lustrous-badge")!.shadowRoot!.querySelector<HTMLElement>("[part='badge']")!;
      expect(css(badgeInner, "padding-inline-start")).toBe("8px");

      // Hover truncation tooltip stays active at <=768px in compact mode.
      const tip = el.shadowRoot!.querySelector<HTMLElement & { open: boolean; content: string }>("lustrous-tooltip.item-tip")!;
      await userEvent.hover(item);
      await expect.poll(() => tip.open).toBe(true);
      expect(tip.content).toContain("very long compact menu item label");

      // Explicit density="responsive" overrides inherited ancestor data-menu-density="compact".
      el.density = "responsive";
      await el.updateComplete;
      expect(menu.classList.contains("compact")).toBe(false);
      expect(css(item, "min-height")).toBe("44px");

      // Desktop submenu panels also receive .compact.
      el.density = "compact";
      await setViewport(1200, 800);
      await el.updateComplete;
      const sub = el.shadowRoot!.querySelector<HTMLElement>(".menu[data-path='1']")!;
      expect(sub.classList.contains("compact")).toBe(true);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("applies RTL-aware align-offset for start and end alignments and repositions while open", async () => {
    await setViewport(1200, 800);
    for (const dir of ["ltr", "rtl"] as const) {
      for (const align of ["start", "end"] as const) {
        const wrap = await fixture<HTMLElement>(
          `<div dir="${dir}" style="padding: 40px 420px"><lustrous-menu align="${align}"><button slot="trigger" style="width: 100px">Anchor</button></lustrous-menu></div>`,
        );
        const el = wrap.querySelector<LustrousMenu>("lustrous-menu")!;
        const trigger = el.querySelector("button")!;
        el.items = [{ type: "action", label: "Item" }];
        el.open = true;
        await el.updateComplete;
        const menu = root(el);
        const baseLeft = parseFloat(menu.style.left);

        el.alignOffset = -12;
        await el.updateComplete;
        expect(el.getAttribute("align-offset")).toBe("-12");
        const shiftedLeft = parseFloat(menu.style.left);
        const expectedDelta = dir === "ltr" ? (align === "start" ? -12 : 12) : align === "start" ? 12 : -12;
        expect(shiftedLeft - baseLeft, `dir=${dir} align=${align}`).toBe(expectedDelta);

        const rect = trigger.getBoundingClientRect();
        if (align === "end" && dir === "ltr") expect(shiftedLeft + menu.offsetWidth).toBeGreaterThan(rect.right);
        if (align === "end" && dir === "rtl") expect(shiftedLeft).toBeLessThan(rect.left);
        el.open = false;
        await el.updateComplete;
      }
    }
  });

  it("forwards collision-avoidance attribute ('none') and object form to prevent flipping", async () => {
    await setViewport(1200, 400);
    try {
      const wrap = await fixture<HTMLElement>(
        `<div style="position: fixed; bottom: 16px; left: 200px"><lustrous-menu side="bottom" collision-avoidance="none"><button slot="trigger">Bottom</button></lustrous-menu></div>`,
      );
      const el = wrap.querySelector<LustrousMenu>("lustrous-menu")!;
      el.items = Array.from({ length: 5 }, (_, i) => ({ type: "action", label: `Action ${i + 1}` }));
      el.open = true;
      await el.updateComplete;
      expect(root(el).dataset.side).toBe("bottom");

      el.collisionAvoidance = "flip";
      await el.updateComplete;
      expect(root(el).dataset.side).toBe("top");

      el.collisionAvoidance = { side: "none", align: "shift", fallbackAxisSide: "none" };
      await el.updateComplete;
      expect(root(el).dataset.side).toBe("bottom");
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("dispatches cancelable lustrous-open-change with reasons and aborts cleanly when prevented", async () => {
    const outside = await fixture<HTMLInputElement>(`<input aria-label="Companion" />`);
    const { el, trigger } = await make([
      { type: "action", label: "First" },
      { type: "action", label: "Second" },
    ]);
    const events: { open: boolean; reason: LustrousMenuOpenChangeReason; hasSource: boolean; cancelable: boolean }[] = [];
    const toggles: boolean[] = [];
    let vetoReason: LustrousMenuOpenChangeReason | null = null;
    el.addEventListener("lustrous-open-change", (e: LustrousMenuOpenChangeEvent) => {
      events.push({ open: e.detail.open, reason: e.detail.reason, hasSource: Boolean(e.detail.sourceEvent), cancelable: e.cancelable });
      expect(e.bubbles).toBe(false);
      expect(e.composed).toBe(false);
      if (vetoReason === e.detail.reason) e.preventDefault();
    });
    el.addEventListener("lustrous-toggle", (e) => toggles.push((e as CustomEvent<{ open: boolean }>).detail.open));

    vetoReason = "trigger-press";
    await userEvent.click(trigger);
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(toggles).toEqual([]);

    vetoReason = null;
    await userEvent.click(trigger);
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(toggles).toEqual([true]);

    vetoReason = "outside-press";
    await userEvent.click(outside);
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(events.at(-1)).toMatchObject({ open: false, reason: "outside-press", hasSource: true, cancelable: true });

    const firstItem = root(el).querySelector<HTMLElement>(".item")!;
    firstItem.focus();
    vetoReason = "escape-key";
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(focused(el)).toBe(firstItem);

    vetoReason = "focus-out";
    outside.focus();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(events.at(-1)).toMatchObject({ open: false, reason: "focus-out", hasSource: true });

    firstItem.focus();
    vetoReason = null;
    outside.focus();
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(toggles).toEqual([true, false]);

    el.show();
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(events.at(-1)).toMatchObject({ open: true, reason: "imperative" });
    el.hide();
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(events.at(-1)).toMatchObject({ open: false, reason: "imperative" });
  });

  it("closes sibling triggered menus on open while detached menus ignore sibling-open", async () => {
    await setViewport(1200, 800);
    const row = await fixture<HTMLElement>(`
      <div style="display: flex; gap: 300px">
        <lustrous-menu id="m1"><button slot="trigger">First</button></lustrous-menu>
        <lustrous-menu id="m2" open-on-hover hover-open-delay="0"><button slot="trigger">Second</button></lustrous-menu>
        <button id="detached-anchor">Detached</button>
        <lustrous-menu id="m3"></lustrous-menu>
      </div>
    `);
    const first = { el: row.querySelector<LustrousMenu>("#m1")!, trigger: row.querySelector<HTMLButtonElement>("#m1 button")! };
    const second = { el: row.querySelector<LustrousMenu>("#m2")!, trigger: row.querySelector<HTMLButtonElement>("#m2 button")! };
    const anchorBtn = row.querySelector<HTMLButtonElement>("#detached-anchor")!;
    const detached = row.querySelector<LustrousMenu>("#m3")!;
    first.el.items = [{ type: "action", label: "A" }];
    second.el.items = [{ type: "action", label: "B" }];
    detached.anchor = anchorBtn;
    detached.items = [{ type: "action", label: "C" }];
    await Promise.all([first.el.updateComplete, second.el.updateComplete, detached.updateComplete]);

    const firstReasons: LustrousMenuOpenChangeReason[] = [];
    const detachedReasons: LustrousMenuOpenChangeReason[] = [];
    let vetoFirstSibling = true;
    first.el.addEventListener("lustrous-open-change", (e) => {
      firstReasons.push(e.detail.reason);
      if (vetoFirstSibling && e.detail.reason === "sibling-open") e.preventDefault();
    });
    detached.addEventListener("lustrous-open-change", (e) => detachedReasons.push(e.detail.reason));

    detached.open = true;
    await detached.updateComplete;
    await userEvent.hover(second.trigger);
    await expect.poll(() => second.el.open).toBe(true);
    expect(detached.open).toBe(true);
    expect(detachedReasons).toEqual([]);
    await userEvent.hover(document.body, { position: { x: 1, y: 1 } });
    second.el.open = false;
    await second.el.updateComplete;

    first.el.open = true;
    await first.el.updateComplete;
    await userEvent.hover(second.trigger);
    await expect.poll(() => second.el.open).toBe(true);
    await first.el.updateComplete;
    expect(first.el.open).toBe(true);
    expect(firstReasons).toEqual(["sibling-open"]);
    await userEvent.hover(document.body, { position: { x: 1, y: 1 } });
    second.el.open = false;
    await second.el.updateComplete;

    vetoFirstSibling = false;
    firstReasons.length = 0;
    second.trigger.click();
    await second.el.updateComplete;
    await first.el.updateComplete;
    expect(second.el.open).toBe(true);
    expect(first.el.open).toBe(false);
    expect(firstReasons).toEqual(["sibling-open"]);
  });

  it("applies initial-focus-target ('popup', 'first', 'last') on detached menus", async () => {
    const anchor = await fixture<HTMLButtonElement>(`<button>More</button>`);
    const items: LustrousMenuItem[] = [
      { type: "action", label: "Disabled first", disabled: true },
      { type: "action", label: "Rename" },
      { type: "action", label: "Delete" },
      { type: "action", label: "Disabled last", disabled: true },
    ];
    for (const [mode, expected] of [
      ["popup", "root"],
      ["first", "Rename"],
      ["last", "Delete"],
    ] as const) {
      const el = await fixture<LustrousMenu>(`<lustrous-menu initial-focus-target="${mode}"></lustrous-menu>`);
      el.anchor = anchor;
      el.items = items;
      el.open = true;
      await el.updateComplete;
      await new Promise((r) => requestAnimationFrame(r));
      const active = focused(el)!;
      expect(active).toBeTruthy();
      if (expected === "root") {
        expect(active).toBe(root(el));
        expect(root(el).getAttribute("tabindex")).toBe("-1");
      } else {
        expect(active.textContent).toContain(expected);
      }
      el.open = false;
      await el.updateComplete;
    }
  });

  it("advances focus past a detached anchor on forward Tab (crossing shadow roots) and restores focus on non-item close", async () => {
    const container = await fixture<HTMLElement>(`<div><div id="host"></div><button id="after">After</button></div>`);
    const host = container.querySelector<HTMLElement>("#host")!;
    const after = container.querySelector<HTMLButtonElement>("#after")!;
    const shadow = host.attachShadow({ mode: "open" });
    const shadowAnchor = document.createElement("button");
    shadowAnchor.textContent = "Row actions";
    const menu = document.createElement("lustrous-menu") as LustrousMenu;
    menu.anchor = shadowAnchor;
    menu.items = [
      { type: "action", label: "Rename" },
      { type: "action", label: "Delete" },
    ];
    shadow.append(shadowAnchor, menu);
    await menu.updateComplete;

    // Vetoing forward Tab focus-out keeps menu open and does not advance focus.
    menu.open = true;
    await menu.updateComplete;
    const veto = (e: LustrousMenuOpenChangeEvent) => e.preventDefault();
    menu.addEventListener("lustrous-open-change", veto);
    await userEvent.keyboard("{Tab}");
    await menu.updateComplete;
    expect(menu.open).toBe(true);
    expect(document.activeElement).not.toBe(after);
    menu.removeEventListener("lustrous-open-change", veto);

    // Allowing forward Tab closes detached menu and moves focus past shadow-hosted anchor to #after.
    await userEvent.keyboard("{Tab}");
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(after);

    // Escape on detached menu returns focus to the anchor.
    menu.open = true;
    await menu.updateComplete;
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(shadow.activeElement).toBe(shadowAnchor);

    // Explicit returnFocus=false suppresses anchor return on non-item close.
    menu.returnFocus = false;
    menu.open = true;
    await menu.updateComplete;
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(shadow.activeElement).not.toBe(shadowAnchor);

    // Explicit connected returnFocus overrides anchor return on detached non-item close.
    menu.returnFocus = after;
    menu.open = true;
    await menu.updateComplete;
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(document.activeElement).toBe(after);

    // Forward Tab with no following focusable element falls back to a delegatesFocus custom-element anchor.
    const solo = await fixture<HTMLElement>(`<lustrous-button>Solo anchor</lustrous-button>`);
    const soloMenu = await fixture<LustrousMenu>(`<lustrous-menu></lustrous-menu>`);
    soloMenu.anchor = solo;
    soloMenu.items = [{ type: "action", label: "Only" }];
    after.hidden = true;
    soloMenu.open = true;
    await soloMenu.updateComplete;
    await userEvent.keyboard("{Tab}");
    await soloMenu.updateComplete;
    expect(soloMenu.open).toBe(false);
    expect(document.activeElement).toBe(solo);
  });

  it("supports return-focus-on-escape for triggered and detached menus while keeping outside-click default focus", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <input id="outside" type="text" aria-label="Outside" />
        <input id="composer" type="text" aria-label="Composer" />
        <lustrous-menu id="m">
          <button slot="trigger">Actions</button>
        </lustrous-menu>
      </div>
    `);
    const outside = wrap.querySelector<HTMLInputElement>("#outside")!;
    const composer = wrap.querySelector<HTMLInputElement>("#composer")!;
    const menu = wrap.querySelector<LustrousMenu>("#m")!;
    const trigger = menu.querySelector<HTMLButtonElement>("button")!;
    menu.returnFocus = composer;
    menu.items = [
      { type: "action", label: "Rename" },
      { type: "submenu", label: "More", items: [{ type: "action", label: "Archive" }] },
    ];
    await menu.updateComplete;
    expect(menu.returnFocusOnEscape).toBe(false);
    expect(menu.hasAttribute("return-focus-on-escape")).toBe(false);

    // Default (returnFocusOnEscape=false): Escape focuses trigger, not returnFocus.
    await userEvent.click(trigger);
    await menu.updateComplete;
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(trigger);

    // Enable return-focus-on-escape: reflected attribute; Escape focuses returnFocus.
    menu.returnFocusOnEscape = true;
    await menu.updateComplete;
    expect(menu.hasAttribute("return-focus-on-escape")).toBe(true);
    await userEvent.click(trigger);
    await menu.updateComplete;
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(composer);

    // With an open desktop submenu, first Escape closes only the submenu; second Escape focuses returnFocus.
    await setViewport(1200, 800);
    await userEvent.click(trigger);
    await menu.updateComplete;
    await userEvent.keyboard("{ArrowDown}{ArrowRight}");
    await menu.updateComplete;
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(menu.open).toBe(true);
    expect(focused(menu)?.textContent).toContain("More");
    await userEvent.keyboard("{Escape}");
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(composer);

    // Outside click keeps default focus behavior (does not jump to returnFocus).
    await userEvent.click(trigger);
    await menu.updateComplete;
    await userEvent.click(outside);
    await menu.updateComplete;
    expect(menu.open).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it("keeps menu open for companionElement interactions, bridges trap-free Tab/Shift+Tab, and cleans up document keydown listener", async () => {
    await setViewport(1200, 800);
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");
    try {
      const wrap = await fixture<HTMLElement>(`
        <div style="display: flex; align-items: flex-start; gap: 16px;">
          <lustrous-menu id="m">
            <button slot="trigger">Message actions</button>
          </lustrous-menu>
          <div id="companion" role="toolbar" aria-label="Reactions" style="margin-left: 260px;">
            <lustrous-button id="c1">Like</lustrous-button>
            <button id="c2">Love</button>
          </div>
          <button id="after">After</button>
          <button id="outside">Outside</button>
        </div>
      `);
      const menu = wrap.querySelector<LustrousMenu>("#m")!;
      const trigger = menu.querySelector<HTMLButtonElement>("button")!;
      const companion = wrap.querySelector<HTMLDivElement>("#companion")!;
      const c1 = wrap.querySelector<HTMLElement>("#c1")!;
      const c2 = wrap.querySelector<HTMLButtonElement>("#c2")!;
      const after = wrap.querySelector<HTMLButtonElement>("#after")!;
      const outside = wrap.querySelector<HTMLButtonElement>("#outside")!;
      menu.companionElement = companion;
      menu.items = [
        { type: "action", label: "Copy" },
        { type: "action", label: "Reply" },
      ];
      await menu.updateComplete;

      const addedKeydownBefore = addSpy.mock.calls.filter(([type]) => type === "keydown").length;
      await userEvent.click(trigger);
      await menu.updateComplete;
      const addedKeydownAfterOpen = addSpy.mock.calls.filter(([type]) => type === "keydown").length;
      expect(addedKeydownAfterOpen).toBeGreaterThan(addedKeydownBefore);

      await userEvent.click(c2);
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      c2.focus();
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(document.activeElement).toBe(c2);

      // Shift+Tab from second companion button moves to first companion button (lustrous-button).
      await userEvent.tab({ shift: true });
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(document.activeElement).toBe(c1);

      // Shift+Tab from first companion control focuses the active/first menu item and keeps menu open.
      await userEvent.tab({ shift: true });
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(focused(menu)?.textContent).toContain("Copy");

      // Move active item to "Reply", forward Tab enters first companion control, Shift+Tab returns to "Reply".
      await userEvent.keyboard("{ArrowDown}");
      expect(focused(menu)?.textContent).toContain("Reply");
      await userEvent.tab();
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(document.activeElement).toBe(c1);
      await userEvent.tab({ shift: true });
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(focused(menu)?.textContent).toContain("Reply");

      // Tab -> c1 -> Tab -> c2 -> Tab closes menu and advances past trigger (excluding menu + companion) to #after.
      await userEvent.tab();
      expect(document.activeElement).toBe(c1);
      await userEvent.tab();
      expect(document.activeElement).toBe(c2);
      expect(menu.open).toBe(true);
      const removedBeforeClose = removeSpy.mock.calls.filter(([type]) => type === "keydown").length;
      await userEvent.tab();
      await menu.updateComplete;
      expect(menu.open).toBe(false);
      expect(document.activeElement).toBe(after);
      expect(removeSpy.mock.calls.filter(([type]) => type === "keydown").length).toBeGreaterThan(removedBeforeClose);

      // Escape while focused inside companion closes menu and returns focus to trigger (or returnFocus when enabled).
      await userEvent.click(trigger);
      await menu.updateComplete;
      await userEvent.tab();
      expect(document.activeElement).toBe(c1);
      await userEvent.keyboard("{Escape}");
      await menu.updateComplete;
      expect(menu.open).toBe(false);
      expect(document.activeElement).toBe(trigger);

      menu.returnFocus = outside;
      menu.returnFocusOnEscape = true;
      await userEvent.click(trigger);
      await menu.updateComplete;
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(c1);
      await userEvent.keyboard("{Escape}");
      await menu.updateComplete;
      expect(menu.open).toBe(false);
      expect(document.activeElement).toBe(outside);
      menu.returnFocus = null;
      menu.returnFocusOnEscape = false;

      // Vetoed forward Tab from companion keeps menu open and keeps focus in companion.
      await userEvent.click(trigger);
      await menu.updateComplete;
      await userEvent.keyboard("{Tab}{Tab}");
      expect(document.activeElement).toBe(c2);
      const veto = (e: LustrousMenuOpenChangeEvent) => {
        if (e.detail.reason === "focus-out") e.preventDefault();
      };
      menu.addEventListener("lustrous-open-change", veto);
      await userEvent.keyboard("{Tab}");
      await menu.updateComplete;
      expect(menu.open).toBe(true);
      expect(document.activeElement).toBe(c2);
      menu.removeEventListener("lustrous-open-change", veto);

      // Clicking outside both menu and companion closes the menu.
      await userEvent.click(outside);
      await menu.updateComplete;
      expect(menu.open).toBe(false);

      // Disconnecting while open cleans up the companion document keydown listener.
      await userEvent.click(trigger);
      await menu.updateComplete;
      const removedBeforeDisconnect = removeSpy.mock.calls.filter(([type]) => type === "keydown").length;
      menu.remove();
      expect(removeSpy.mock.calls.filter(([type]) => type === "keydown").length).toBeGreaterThan(removedBeforeDisconnect);
    } finally {
      addSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });

  it("supports badgeTone='accent' with on-surface text, action ariaHasPopup, and link ariaCurrent", async () => {
    const { el, trigger } = await make([
      { type: "action", label: "New feature", badge: "New", badgeTone: "accent", ariaHasPopup: "dialog" },
      { type: "link", label: "Overview", href: "#overview", ariaCurrent: "page" },
      { type: "link", label: "Step 2", href: "#step-2", active: true, ariaCurrent: "step" },
      { type: "link", label: "Forced inactive", href: "#inactive", active: false, ariaCurrent: "page" },
      { type: "link", label: "Disabled current", href: "#disabled", ariaCurrent: "page", disabled: true },
    ]);
    await userEvent.click(trigger);
    await el.updateComplete;
    const [action, overview, step2, forcedInactive, disabledCurrent] = [...root(el).querySelectorAll<HTMLElement>(".item")];
    expect(action!.getAttribute("aria-haspopup")).toBe("dialog");
    const badge = action!.querySelector<HTMLElement>("lustrous-badge")!;
    expect(badge.classList.contains("accent")).toBe(true);
    const badgeInner = badge.shadowRoot!.querySelector<HTMLElement>("[part='badge']")!;
    expect(css(badgeInner, "background-color")).toBe("rgb(224, 231, 255)");
    expect(css(badgeInner, "color")).toBe("rgb(15, 23, 42)");

    expect(overview!.getAttribute("aria-current")).toBe("page");
    expect(overview!.classList.contains("selected")).toBe(true);
    expect(step2!.getAttribute("aria-current")).toBe("step");
    expect(step2!.classList.contains("selected")).toBe(true);
    expect(forcedInactive!.hasAttribute("aria-current")).toBe(false);
    expect(forcedInactive!.classList.contains("selected")).toBe(false);
    expect(disabledCurrent!.hasAttribute("aria-current")).toBe(false);
    expect(disabledCurrent!.classList.contains("selected")).toBe(false);
  });

  it("renders toggle switches as decorative, sets selected-bg when checked with background, and honors closeOnClick", async () => {
    const onStay = vi.fn();
    const onClose = vi.fn();
    const { el, trigger } = await make([
      { type: "toggle", label: "Stay open", checked: true, background: "accent-container", onChange: onStay },
      { type: "toggle", label: "Unchecked bg", checked: false, background: "accent-container" },
      { type: "toggle", label: "Close toggle", checked: false, closeOnClick: true, onChange: onClose },
      { type: "toggle", label: "Checked checkbox bg", control: "checkbox", checked: true, background: "accent-container" },
    ]);
    await userEvent.click(trigger);
    await el.updateComplete;
    const [stay, uncheckedBg, closeToggle, checkboxBg] = [...root(el).querySelectorAll<HTMLElement>(".item")];
    const sw = stay!.querySelector<HTMLElement & { decorative: boolean }>("lustrous-switch")!;
    expect(sw.hasAttribute("decorative")).toBe(true);
    expect(sw.decorative).toBe(true);
    expect(stay!.classList.contains("selected-bg")).toBe(true);
    expect(uncheckedBg!.classList.contains("selected-bg")).toBe(false);
    expect(checkboxBg!.classList.contains("selected-bg")).toBe(true);

    stay!.click();
    await el.updateComplete;
    expect(onStay).toHaveBeenCalledWith(false, undefined);
    expect(el.open).toBe(true);

    closeToggle!.click();
    await el.updateComplete;
    expect(onClose).toHaveBeenCalledWith(true, undefined);
    expect(el.open).toBe(false);
  });

  it("includes forced-colors disabled GrayText, hover-trail inherit, and selected-bg outline rules", async () => {
    const { el } = await make([{ type: "action", label: "Disabled", disabled: true }]);
    const forcedRules = el.shadowRoot!.adoptedStyleSheets
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.conditionText.toLowerCase().includes("forced-colors: active"))
      .map((r) => r.cssText.toLowerCase())
      .join("\n");
    expect(forcedRules).toContain("forced-colors: active");
    expect(forcedRules).toMatch(/\.item\[aria-disabled="true"\][^}]*opacity:\s*1/);
    expect(forcedRules).toMatch(/\.item\[aria-disabled="true"\][^}]*color:\s*graytext/);
    expect(forcedRules).toMatch(/\.item\[aria-disabled="true"\][^}]*--lustrous-text-muted:\s*graytext/);
    expect(forcedRules).toMatch(/\.item\.destructive\[aria-disabled="true"\]/);
    expect(forcedRules).toMatch(/\.item\[aria-disabled="true"\]\s+\.desc/);
    expect(forcedRules).toMatch(/\.item\[aria-disabled="true"\]\s+\.shortcut/);
    expect(forcedRules).toMatch(/\.hover-trail[^}]*color:\s*inherit/);
    expect(forcedRules).toMatch(/\.item\.selected-bg/);
  });

  it("observes only ancestor nodes without subtree:true and emits anchor-hidden on hide or detachment", async () => {
    const observeSpy = vi.spyOn(MutationObserver.prototype, "observe");
    try {
      const wrap = await fixture<HTMLElement>(
        `<div><div id="anchor-wrap"><button id="a">Anchor</button></div><lustrous-menu></lustrous-menu></div>`,
      );
      const anchorWrap = wrap.querySelector<HTMLElement>("#anchor-wrap")!;
      const anchor = wrap.querySelector<HTMLButtonElement>("#a")!;
      const el = wrap.querySelector<LustrousMenu>("lustrous-menu")!;
      el.anchor = anchor;
      el.items = [{ type: "action", label: "Item" }];
      const reasons: LustrousMenuOpenChangeReason[] = [];
      el.addEventListener("lustrous-open-change", (e) => reasons.push(e.detail.reason));

      observeSpy.mockClear();
      el.open = true;
      await el.updateComplete;
      expect(observeSpy.mock.calls.length).toBeGreaterThan(0);
      for (const [, opts] of observeSpy.mock.calls) {
        expect(opts?.subtree).not.toBe(true);
      }

      const computedStyleSpy = vi.spyOn(window, "getComputedStyle");
      try {
        const unrelated = document.createElement("div");
        document.body.append(unrelated);
        unrelated.className = "churn";
        unrelated.remove();
        await Promise.resolve();
        await el.updateComplete;
        expect(el.open).toBe(true);
        expect(computedStyleSpy).not.toHaveBeenCalled();
      } finally {
        computedStyleSpy.mockRestore();
      }

      anchorWrap.hidden = true;
      await expect.poll(() => el.open).toBe(false);
      expect(reasons).toContain("anchor-hidden");

      anchorWrap.hidden = false;
      reasons.length = 0;
      el.open = true;
      await el.updateComplete;
      expect(el.open).toBe(true);

      anchorWrap.remove();
      await expect.poll(() => el.open).toBe(false);
      expect(reasons).toContain("anchor-hidden");
    } finally {
      observeSpy.mockRestore();
    }
  });

  it("does not steal focus if closed before mobile submenu updateComplete settles", async () => {
    await setViewport(390, 844);
    try {
      const outside = await fixture<HTMLButtonElement>(`<button>Outside</button>`);
      const { el, trigger } = await make([
        {
          type: "submenu",
          label: "Theme",
          items: [{ type: "action", label: "Dark" }],
        },
      ]);
      await userEvent.click(trigger);
      await el.updateComplete;

      root(el).querySelector<HTMLElement>(".item[data-mobile-sub]")!.click();
      el.open = false;
      outside.focus();
      await el.updateComplete;
      await new Promise((r) => setTimeout(r, 20));
      expect(el.open).toBe(false);
      expect(document.activeElement).toBe(outside);

      el.open = true;
      await el.updateComplete;
      root(el).querySelector<HTMLElement>(".item[data-mobile-sub]")!.click();
      await el.updateComplete;
      root(el).querySelector<HTMLElement>(".mobile-sub-header")!.click();
      el.open = false;
      outside.focus();
      await el.updateComplete;
      await new Promise((r) => setTimeout(r, 20));
      expect(el.open).toBe(false);
      expect(document.activeElement).toBe(outside);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("fires deduplicated submenu onOpenChange and lustrous-submenu-open-change on desktop flyouts, closing deepest-first with error isolation", async () => {
    await setViewport(1200, 800);
    const events: Array<{ id?: string; label: string; open: boolean }> = [];
    const log: string[] = [];
    let throwInChild = false;

    const { el, trigger } = await make([
      {
        type: "submenu",
        id: "skills",
        label: "Skills",
        onOpenChange: (open) => log.push(`skills:${open}`),
        items: [
          {
            type: "submenu",
            id: "export",
            label: "Export",
            onOpenChange: (open) => {
              log.push(`export:${open}`);
              if (!open && throwInChild) throw new Error("child close boom");
            },
            items: [{ type: "action", label: "PDF" }],
          },
        ],
      },
      {
        type: "submenu",
        id: "theme",
        label: "Theme",
        onOpenChange: (open) => log.push(`theme:${open}`),
        items: [{ type: "action", label: "Dark" }],
      },
      { type: "action", label: "Settings" },
    ]);
    el.addEventListener("lustrous-submenu-open-change", (e: LustrousMenuSubmenuOpenChangeEvent) => {
      events.push(e.detail);
    });

    await userEvent.click(trigger);
    await el.updateComplete;

    const skillsTrigger = root(el).querySelector<HTMLElement>(".item[data-sub='0']")!;
    await userEvent.hover(skillsTrigger);
    await el.updateComplete;
    expect(log).toEqual(["skills:true"]);
    expect(events).toEqual([{ id: "skills", label: "Skills", open: true }]);

    await userEvent.keyboard("{ArrowRight}");
    await el.updateComplete;
    expect(log).toEqual(["skills:true"]);
    expect(events).toHaveLength(1);

    await userEvent.keyboard("{ArrowRight}");
    await el.updateComplete;
    expect(log).toEqual(["skills:true", "export:true"]);

    const themeTrigger = root(el).querySelector<HTMLElement>(".item[data-sub='1']")!;
    await userEvent.hover(themeTrigger);
    await el.updateComplete;
    expect(log).toEqual(["skills:true", "export:true", "export:false", "skills:false", "theme:true"]);

    await userEvent.keyboard("{ArrowRight}");
    await userEvent.keyboard("{ArrowLeft}");
    await el.updateComplete;
    expect(log.at(-1)).toBe("theme:false");

    log.length = 0;
    events.length = 0;
    await userEvent.hover(skillsTrigger);
    await el.updateComplete;
    const exportTrigger = el.shadowRoot!.querySelector<HTMLElement>(".item[data-sub='0/0']")!;
    await userEvent.hover(exportTrigger);
    await el.updateComplete;

    log.length = 0;
    events.length = 0;
    throwInChild = true;
    expect(() => el.hide()).toThrow("child close boom");
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(log).toEqual(["export:false", "skills:false"]);
    expect(events).toEqual([
      { id: "export", label: "Export", open: false },
      { id: "skills", label: "Skills", open: false },
    ]);
    throwInChild = false;

    // Controlled open=false flip and defaultOpen do NOT synthesize extra notifications.
    log.length = 0;
    events.length = 0;
    el.items = [
      {
        type: "submenu",
        label: "Default Sub",
        defaultOpen: true,
        onOpenChange: (open) => log.push(`default:${open}`),
        items: [{ type: "action", label: "One" }],
      },
    ];
    el.open = true;
    await el.updateComplete;
    expect(log).toEqual([]);
    expect(events).toEqual([]);
    el.open = false;
    await el.updateComplete;
    expect(log).toEqual([]);
    expect(events).toEqual([]);

    // Interactive close of defaultOpen submenu notifies false once (omitting id when undefined).
    el.open = true;
    await el.updateComplete;
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(log).toEqual(["default:false"]);
    expect(events).toEqual([{ label: "Default Sub", open: false }]);
  });

  it("fires deduplicated submenu onOpenChange and lustrous-submenu-open-change on mobile drill-down, closing deepest-first with error isolation", async () => {
    await setViewport(390, 844);
    try {
      const events: Array<{ id?: string; label: string; open: boolean }> = [];
      const log: string[] = [];
      let throwInInner = false;

      const { el, trigger } = await make([
        {
          type: "submenu",
          id: "outer",
          label: "Outer",
          onOpenChange: (open) => log.push(`outer:${open}`),
          items: [
            {
              type: "submenu",
              id: "inner",
              label: "Inner",
              onOpenChange: (open) => {
                log.push(`inner:${open}`);
                if (!open && throwInInner) throw new Error("inner mobile boom");
              },
              items: [{ type: "action", label: "Leaf" }],
            },
          ],
        },
      ]);
      el.addEventListener("lustrous-submenu-open-change", (e: LustrousMenuSubmenuOpenChangeEvent) => {
        events.push(e.detail);
      });

      await userEvent.click(trigger);
      await el.updateComplete;

      const outerBtn = root(el).querySelector<HTMLElement>(".item[data-mobile-sub='outer']")!;
      outerBtn.click();
      outerBtn.click();
      await el.updateComplete;
      expect(log).toEqual(["outer:true"]);
      expect(events).toEqual([{ id: "outer", label: "Outer", open: true }]);

      root(el).querySelector<HTMLElement>(".item[data-mobile-sub='inner']")!.click();
      await el.updateComplete;
      expect(log).toEqual(["outer:true", "inner:true"]);
      root(el).querySelector<HTMLElement>(".mobile-sub-header")!.click();
      await el.updateComplete;
      expect(log).toEqual(["outer:true", "inner:true", "inner:false"]);
      expect(events.at(-1)).toEqual({ id: "inner", label: "Inner", open: false });

      root(el).querySelector<HTMLElement>(".item[data-mobile-sub='inner']")!.click();
      await el.updateComplete;
      log.length = 0;
      events.length = 0;
      throwInInner = true;
      expect(() => el.hide()).toThrow("inner mobile boom");
      await el.updateComplete;
      expect(el.open).toBe(false);
      expect(log).toEqual(["inner:false", "outer:false"]);
      expect(events).toEqual([
        { id: "inner", label: "Inner", open: false },
        { id: "outer", label: "Outer", open: false },
      ]);
      throwInInner = false;

      // Controlled open=false flip and viewport resize do NOT synthesize false.
      await userEvent.click(trigger);
      await el.updateComplete;
      root(el).querySelector<HTMLElement>(".item[data-mobile-sub='outer']")!.click();
      await el.updateComplete;
      log.length = 0;
      events.length = 0;
      el.open = false;
      await el.updateComplete;
      expect(log).toEqual([]);
      expect(events).toEqual([]);

      await userEvent.click(trigger);
      await el.updateComplete;
      root(el).querySelector<HTMLElement>(".item[data-mobile-sub='outer']")!.click();
      await el.updateComplete;
      log.length = 0;
      events.length = 0;
      await setViewport(1200, 800);
      await el.updateComplete;
      expect(log).toEqual([]);
      expect(events).toEqual([]);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("supports frosted glass platter surface via attribute, shadow-crossing data-menu-surface, nested submenus, and light/dark tokens", async () => {
    await setViewport(1200, 800);
    installLustrousTheme();
    setLustrousTheme("light");

    const outer = await fixture<HTMLElement>(`<div data-menu-surface="glass"><div id="inner-host"></div></div>`);
    const shadow = outer.querySelector("#inner-host")!.attachShadow({ mode: "open" });
    const el = document.createElement("lustrous-menu") as LustrousMenu;
    el.innerHTML = `<button slot="trigger">Glass</button>`;
    el.items = [
      {
        type: "submenu",
        label: "Appearance",
        items: [
          {
            type: "submenu",
            label: "Density",
            items: [{ type: "action", label: "Compact" }],
          },
        ],
      },
      { type: "divider" },
      { type: "action", label: "Reset" },
    ];
    shadow.append(el);
    await el.updateComplete;

    el.open = true;
    await el.updateComplete;

    const menu = root(el);
    menu.getAnimations().forEach((a) => a.finish());
    expect(menu.classList.contains("glass")).toBe(true);
    expect(css(menu, "background-color")).toBe(platterMaterialLight.background);
    expect(css(menu, "backdrop-filter")).toMatch(/^blur\(36px\) saturate\((1\.8|180%)\)$/);
    expect(css(menu, "--lustrous-platter-backdrop-filter")).toBe(platterMaterialLight["backdrop-filter"]);
    expect(css(menu, "border-top-color")).toBe(platterMaterialLight["border-color"]);
    expect(css(menu, "border-top-style")).toBe("solid");
    expect(css(menu, "border-top-width")).toBe("1px");
    expect(css(menu, "box-shadow")).not.toBe("none");
    expect(css(menu, "--lustrous-color-on-surface")).toBe(platterMaterialLightColors["on-surface"]);
    expect(css(menu, "--lustrous-color-on-surface-variant")).toBe(platterMaterialLightColors["on-surface-variant"]);
    expect(css(menu, "--lustrous-color-state-hover")).toBe(platterMaterialLightColors["state-hover"]);
    expect(css(menu, "--lustrous-color-state-pressed")).toBe(platterMaterialLightColors["state-pressed"]);
    expect(css(menu, "--lustrous-color-state-focus")).toBe(platterMaterialLightColors["state-focus"]);
    expect(css(menu, "--lustrous-color-outline-variant")).toBe(platterMaterialLight["border-color"]);

    // Propagates .glass to all nested submenu panels and applies platter submenu-open fill.
    const subTrigger = menu.querySelector<HTMLElement>(".item[data-sub='0']")!;
    subTrigger.focus();
    await userEvent.keyboard("{ArrowRight}");
    await el.updateComplete;
    const sub1 = el.shadowRoot!.querySelector<HTMLElement>(".menu[data-path='0']")!;
    expect(sub1.matches(":popover-open")).toBe(true);
    expect(sub1.classList.contains("glass")).toBe(true);
    expect(css(subTrigger, "background-color")).toBe(platterMaterialLightColors["state-pressed"]);

    await userEvent.keyboard("{ArrowRight}");
    await el.updateComplete;
    const sub2 = el.shadowRoot!.querySelector<HTMLElement>(".menu[data-path='0/0']")!;
    expect(sub2.matches(":popover-open")).toBe(true);
    expect(sub2.classList.contains("glass")).toBe(true);

    // Explicit surface="default" overrides inherited data-menu-surface="glass".
    el.surface = "default";
    await el.updateComplete;
    expect(el.getAttribute("surface")).toBe("default");
    expect(menu.classList.contains("glass")).toBe(false);
    expect(sub1.classList.contains("glass")).toBe(false);
    expect(sub2.classList.contains("glass")).toBe(false);

    // Explicit surface="glass" on a dark-themed menu resolves dark platter tokens.
    const darkWrap = await fixture<HTMLElement>(`<div data-theme="dark"><lustrous-menu surface="glass"><button slot="trigger">Dark glass</button></lustrous-menu></div>`);
    const darkMenu = darkWrap.querySelector<LustrousMenu>("lustrous-menu")!;
    darkMenu.items = [
      { type: "submenu", label: "Theme", items: [{ type: "action", label: "Slate" }] },
    ];
    darkMenu.open = true;
    await darkMenu.updateComplete;
    const darkPanel = root(darkMenu);
    darkPanel.getAnimations().forEach((a) => a.finish());
    expect(darkPanel.classList.contains("glass")).toBe(true);
    expect(css(darkPanel, "background-color")).toBe(platterMaterialDark.background);
    expect(css(darkPanel, "backdrop-filter")).toMatch(/^blur\(26px\) saturate\((1\.8|180%)\)$/);
    expect(css(darkPanel, "--lustrous-platter-backdrop-filter")).toBe(platterMaterialDark["backdrop-filter"]);
    expect(css(darkPanel, "border-top-color")).toBe(platterMaterialDark["border-color"]);
    expect(css(darkPanel, "--lustrous-color-on-surface")).toBe(darkColors["on-surface"]);
    expect(css(darkPanel, "--lustrous-color-on-surface-variant")).toBe(darkColors["on-surface-variant"]);
    expect(css(darkPanel, "--lustrous-color-outline-variant")).toBe(platterMaterialDark["border-color"]);
    const darkSubTrigger = darkPanel.querySelector<HTMLElement>(".item[data-sub='0']")!;
    darkSubTrigger.focus();
    await userEvent.keyboard("{ArrowRight}");
    await darkMenu.updateComplete;
    expect(css(darkSubTrigger, "background-color")).toBe(platterMaterialDark["background-hover"]);
    expect(darkMenu.shadowRoot!.querySelector<HTMLElement>(".menu[data-path='0']")!.classList.contains("glass")).toBe(true);

    // Verify prefers-reduced-transparency and forced-colors media fallback rules exist.
    const mediaRules = darkMenu.shadowRoot!.adoptedStyleSheets
      .flatMap((sheet) => [...sheet.cssRules])
      .filter((r): r is CSSMediaRule => r instanceof CSSMediaRule);
    const reducedTransparencyCss = mediaRules
      .filter((r) => r.conditionText.toLowerCase().includes("prefers-reduced-transparency: reduce"))
      .map((r) => r.cssText.toLowerCase())
      .join("\n");
    expect(reducedTransparencyCss).toContain("var(--lustrous-color-surface-bright)");
    expect(reducedTransparencyCss).toMatch(/backdrop-filter:\s*none/);

    const forcedColorsCss = mediaRules
      .filter((r) => r.conditionText.toLowerCase().includes("forced-colors: active"))
      .map((r) => r.cssText.toLowerCase())
      .join("\n");
    expect(forcedColorsCss).toMatch(/\.menu\.glass[^}]*border:\s*1px solid canvastext/);
    expect(forcedColorsCss).toMatch(/\.menu\.glass[^}]*backdrop-filter:\s*none/);
  });

  it("keeps open-on-hover menu open on pointerleave while keyboard focus is inside and closes on focus-out or Escape", async () => {
    await setViewport(1200, 800);
    const wrap = await fixture<HTMLElement>(`
      <div style="padding: 80px; display: flex; gap: 200px">
        <lustrous-menu id="hover-menu" open-on-hover hover-open-delay="0" hover-close-delay="0">
          <button slot="trigger" id="trig">Hover menu</button>
        </lustrous-menu>
        <button id="outside">Outside</button>
      </div>
    `);
    const menu = wrap.querySelector<LustrousMenu>("#hover-menu")!;
    const trig = wrap.querySelector<HTMLButtonElement>("#trig")!;
    const outside = wrap.querySelector<HTMLButtonElement>("#outside")!;
    menu.items = [
      { type: "action", label: "First" },
      { type: "action", label: "Second" },
    ];
    await menu.updateComplete;

    await userEvent.hover(trig);
    await expect.poll(() => menu.open).toBe(true);

    // Focus an item inside the menu and move the pointer away.
    const firstItem = root(menu).querySelector<HTMLElement>(".item")!;
    firstItem.focus();
    await userEvent.hover(outside);
    await new Promise((r) => setTimeout(r, 250));
    expect(menu.open).toBe(true);

    // Moving focus outside closes the menu.
    outside.focus();
    await expect.poll(() => menu.open).toBe(false);

    // Reopen on hover, focus inside, leave pointer, then press Escape.
    await userEvent.hover(trig);
    await expect.poll(() => menu.open).toBe(true);
    root(menu).querySelector<HTMLElement>(".item")!.focus();
    await userEvent.hover(outside);
    await new Promise((r) => setTimeout(r, 250));
    expect(menu.open).toBe(true);

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => menu.open).toBe(false);
  });

  it("allows keyboard focus on disabled items with item.tooltip, exposes aria-description, blocks activation, skips disabled items without tooltip, and dismisses item tooltip before menu on Escape", async () => {
    await setViewport(1200, 800);
    const { el, trigger } = await make([
      { type: "action", id: "first", label: "First" },
      { type: "action", id: "disabled-no-tip", label: "Disabled plain", disabled: true },
      { type: "action", id: "disabled-with-tip", label: "Offline export", disabled: true, tooltip: "Reconnect to export" },
      { type: "action", id: "last", label: "Last" },
    ]);
    const onSelect = vi.fn();
    el.addEventListener("lustrous-select", onSelect);

    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await el.updateComplete;
    expect(el.open).toBe(true);

    const items = [...root(el).querySelectorAll<HTMLElement>(".item")];
    const [first, disabledPlain, disabledWithTip, last] = items;
    expect(el.shadowRoot!.activeElement).toBe(first);

    // ArrowDown skips disabled item without tooltip and lands on disabled item with tooltip.
    await userEvent.keyboard("{ArrowDown}");
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).toBe(disabledWithTip);
    expect(disabledPlain!.tabIndex).toBe(-1);
    expect(disabledWithTip!.getAttribute("aria-disabled")).toBe("true");

    // Focusing the disabled item with tooltip opens its tooltip and sets aria-description.
    const tip = el.shadowRoot!.querySelector<HTMLElement & { open: boolean; content: string }>("lustrous-tooltip.item-tip")!;
    await expect.poll(() => tip.open).toBe(true);
    expect(tip.content).toBe("Reconnect to export");
    await expect.poll(() => disabledWithTip!.getAttribute("aria-description")).toBe("Reconnect to export");

    // Enter, Space, and click remain inert on disabled items and do not fire lustrous-select.
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    disabledWithTip!.click();
    await el.updateComplete;
    expect(onSelect).not.toHaveBeenCalled();
    expect(el.open).toBe(true);

    // First Escape closes only the item tooltip and leaves the menu open.
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => tip.open).toBe(false);
    expect(el.open).toBe(true);
    await expect.poll(() => disabledWithTip!.hasAttribute("aria-description")).toBe(false);

    // ArrowDown continues to the last enabled item.
    await userEvent.keyboard("{ArrowDown}");
    expect(el.shadowRoot!.activeElement).toBe(last);

    // Second Escape closes the menu.
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => el.open).toBe(false);
  });

  it("keeps item tooltip open when pointer travels from item onto tooltip bubble and back onto item", async () => {
    await setViewport(1200, 800);
    const { el, trigger } = await make([
      { type: "action", id: "export", label: "Offline export", disabled: true, tooltip: "Reconnect to export" },
    ]);
    await userEvent.click(trigger);
    await expect.poll(() => el.open).toBe(true);

    const item = root(el).querySelector<HTMLElement>(".item")!;
    const tip = el.shadowRoot!.querySelector<HTMLElement & { open: boolean; updateComplete: Promise<boolean> }>("lustrous-tooltip.item-tip")!;

    await userEvent.hover(item);
    await expect.poll(() => tip.open).toBe(true);
    await tip.updateComplete;
    const bubble = tip.querySelector<HTMLElement>('[slot="bubble"]')!;
    bubble.getAnimations().forEach((a) => a.finish());

    await userEvent.hover(bubble);
    await new Promise((r) => setTimeout(r, 200));
    expect(tip.open).toBe(true);

    // Return pointer from bubble back to the same menu item -> tooltip stays open.
    await userEvent.hover(item);
    await new Promise((r) => setTimeout(r, 250));
    expect(tip.open).toBe(true);
  });

  it("updates roving tabindex and item tooltips imperatively without re-rendering LustrousMenu", async () => {
    await setViewport(1200, 800);
    const { el, trigger } = await make([
      { type: "action", id: "one", label: "First action", tooltip: "Tip 1" },
      { type: "action", id: "two", label: "Second action" },
      { type: "action", id: "three", label: "Third action", tooltip: "Tip 3" },
    ]);
    await userEvent.click(trigger);
    await expect.poll(() => el.open).toBe(true);
    await el.updateComplete;

    const renderSpy = vi.spyOn(el as unknown as { render: () => unknown }, "render");
    try {
      const items = [...root(el).querySelectorAll<HTMLElement>(".item")];
      items[0]!.focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(items[1]!.tabIndex).toBe(0);
      expect(items[0]!.tabIndex).toBe(-1);

      await userEvent.keyboard("{ArrowDown}");
      expect(items[2]!.tabIndex).toBe(0);
      expect(items[1]!.tabIndex).toBe(-1);

      await userEvent.hover(items[0]!);
      await el.updateComplete;
      expect(renderSpy).not.toHaveBeenCalled();
    } finally {
      renderSpy.mockRestore();
    }
  });
});
