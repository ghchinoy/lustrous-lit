import { beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture, setViewport } from "../../test/fixture.js";
import "../lustrous-prose-text/lustrous-prose-text.js";
import type { LustrousTooltip } from "../lustrous-tooltip/lustrous-tooltip.js";
import type {
  LustrousSidebar,
  LustrousSidebarCollapse,
  LustrousSidebarDrawer,
  LustrousSidebarGroup,
  LustrousSidebarHeader,
  LustrousSidebarIconButton,
  LustrousSidebarItem,
  LustrousSidebarMessage,
  LustrousSidebarSection,
} from "./lustrous-sidebar.js";
import "./lustrous-sidebar.js";

const row = (el: LustrousSidebarItem) => el.shadowRoot!.querySelector<HTMLElement>("[part=row]")!;

async function make(attrs = "") {
  const wrap = await fixture<HTMLElement>(`<div style="height: 600px; display: flex">
    <lustrous-sidebar label="Main" ${attrs}>
      <lustrous-sidebar-header label="Studio"><span slot="logo">◆</span></lustrous-sidebar-header>
      <lustrous-sidebar-nav>
        <lustrous-sidebar-item id="home" icon="home" label="Overview" active></lustrous-sidebar-item>
        <lustrous-sidebar-item id="docs" icon="book" label="Docs" href="/docs"></lustrous-sidebar-item>
        <lustrous-sidebar-scroll-area>
          <lustrous-sidebar-section heading="Recent" collapsible>
            <lustrous-sidebar-item id="recent" label="Q4 Architecture" meta="5m" pinned badge></lustrous-sidebar-item>
          </lustrous-sidebar-section>
        </lustrous-sidebar-scroll-area>
      </lustrous-sidebar-nav>
      <lustrous-sidebar-footer>
        <lustrous-sidebar-item id="settings" icon="settings" label="Settings"></lustrous-sidebar-item>
      </lustrous-sidebar-footer>
    </lustrous-sidebar>
  </div>`);
  const el = wrap.querySelector<LustrousSidebar>("lustrous-sidebar")!;
  const items = [...wrap.querySelectorAll<LustrousSidebarItem>("lustrous-sidebar-item")];
  await Promise.all([el.updateComplete, ...items.map((i) => i.updateComplete)]);
  const item = (id: string) => wrap.querySelector<LustrousSidebarItem>(`#${id}`)!;
  return { el, wrap, item };
}

describe("lustrous-sidebar", () => {
  beforeEach(() => setViewport(1200, 800));

  it("collapses smoothly from 272px to 56px with cancelable lustrous-change and keeps icon x-alignment", async () => {
    const { el, wrap, item } = await make();
    await expect.poll(() => css(el, "width")).toBe("272px");

    const onChange = vi.fn();
    el.addEventListener("lustrous-change", (e) => onChange(e.detail.collapsed));
    const iconLeftBefore = row(item("home")).querySelector(".icon")!.getBoundingClientRect().left;

    const toggle = wrap
      .querySelector("lustrous-sidebar-header")!
      .shadowRoot!.querySelector("lustrous-sidebar-icon-button")!;
    toggle.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;

    expect(onChange).toHaveBeenCalledWith(true);
    expect(el.collapsed).toBe(true);
    await expect.poll(() => css(el, "width")).toBe("56px");
    await expect.poll(() => css(row(item("home")).querySelector(".label")!, "opacity")).toBe("0");
    expect(Math.round(row(item("home")).querySelector(".icon")!.getBoundingClientRect().left)).toBe(
      Math.round(iconLeftBefore),
    );
  });

  it("syncs truncationTarget on lustrous-tooltip in updated() and supports lazy overflow actions + badges", async () => {
    const { item } = await make();
    const home = item("home");
    const tip = home.shadowRoot!.querySelector<LustrousTooltip>("lustrous-tooltip.row-tip")!;
    expect(tip.onlyWhenTruncated).toBe(true);
    expect(tip.truncationTarget).toBe(home.shadowRoot!.querySelector(".label"));

    const recent = item("recent");
    recent.actions = [
      { type: "action", label: "Rename" },
      { type: "action", label: "Delete", destructive: true },
    ];
    await recent.updateComplete;
    expect(recent.shadowRoot!.querySelector("lustrous-menu.actions")).toBeNull();
    const overflow = recent.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.overflow")!;
    expect(overflow.getAttribute("aria-label")).toBe("More options for Q4 Architecture");
    overflow.focus();
    await expect.poll(() => css(overflow, "opacity")).toBe("1");
    await userEvent.keyboard("{Enter}");
    await recent.updateComplete;
    const actionsMenu = recent.shadowRoot!.querySelector<HTMLElement & { open: boolean }>("lustrous-menu.actions")!;
    expect(actionsMenu).not.toBeNull();
    await expect.poll(() => actionsMenu.open).toBe(true);
  });

  it("applies mobile touch sizing below 960px and dismisses lustrous-sidebar-drawer from the header close button", async () => {
    try {
      await setViewport(400, 800);
      const wrap = await fixture<HTMLElement>(`<div>
        <button id="opener">Menu</button>
        <lustrous-sidebar-drawer label="Side navigation">
          <lustrous-sidebar label="Main">
            <lustrous-sidebar-header label="Studio"><span slot="logo">◆</span></lustrous-sidebar-header>
            <lustrous-sidebar-nav>
              <lustrous-sidebar-item id="a" icon="home" label="Overview"></lustrous-sidebar-item>
              <lustrous-sidebar-item id="b" icon="folder" label="Project"></lustrous-sidebar-item>
            </lustrous-sidebar-nav>
          </lustrous-sidebar>
        </lustrous-sidebar-drawer>
      </div>`);
      const drawer = wrap.querySelector<LustrousSidebarDrawer>("lustrous-sidebar-drawer")!;
      const opener = wrap.querySelector<HTMLButtonElement>("#opener")!;
      const itemEl = wrap.querySelector<LustrousSidebarItem>("#a")!;
      const itemWithActions = wrap.querySelector<LustrousSidebarItem>("#b")!;
      itemWithActions.actions = [{ type: "action", label: "Rename" }];
      opener.focus();
      drawer.returnFocus = opener;
      drawer.open = true;
      await Promise.all([drawer.updateComplete, itemEl.updateComplete, itemWithActions.updateComplete]);

      await expect.poll(() => css(row(itemEl), "height")).toBe("44px");
      const overflow = itemWithActions.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.overflow")!;
      expect(overflow.getAttribute("size")).toBe("s");
      expect(Math.round(overflow.getBoundingClientRect().width)).toBe(36);

      const reasons: string[] = [];
      drawer.addEventListener("lustrous-close-request", (e) => reasons.push(e.detail.reason));
      const headerBtn = wrap
        .querySelector("lustrous-sidebar-header")!
        .shadowRoot!.querySelector("lustrous-sidebar-icon-button")!
        .shadowRoot!.querySelector("button")!;
      headerBtn.click();
      await drawer.updateComplete;

      expect(reasons).toEqual(["dismiss"]);
      expect(drawer.open).toBe(false);
      await expect.poll(() => document.activeElement, { timeout: 1500 }).toBe(opener);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("supports compact-panel density, surface-tone, leading-back header, pill-badge, collapsed unread dot, and inline rename", async () => {
    const wrap = await fixture<HTMLElement>(`<div style="height: 500px; width: 320px;">
      <lustrous-sidebar density="compact-panel" surface-tone="surface" label="Panel">
        <lustrous-sidebar-header label="Threads" dismiss-variant="leading-back"></lustrous-sidebar-header>
        <lustrous-sidebar-nav>
          <lustrous-sidebar-scroll-area>
            <lustrous-sidebar-item id="t1" icon="docs" label="Architecture" pill-badge="New" badge="unread"></lustrous-sidebar-item>
          </lustrous-sidebar-scroll-area>
        </lustrous-sidebar-nav>
      </lustrous-sidebar>
    </div>`);
    const sb = wrap.querySelector<LustrousSidebar>("lustrous-sidebar")!;
    const header = wrap.querySelector<LustrousSidebarHeader>("lustrous-sidebar-header")!;
    const scrollArea = wrap.querySelector("lustrous-sidebar-scroll-area")!;
    const itemEl = wrap.querySelector<LustrousSidebarItem>("#t1")!;
    await Promise.all([sb.updateComplete, header.updateComplete, scrollArea.updateComplete, itemEl.updateComplete]);

    expect(css(row(itemEl), "height")).toBe("40px");
    expect(scrollArea.shadowRoot!.querySelector("lustrous-scrollable-box")!.getAttribute("scrim-size")).toBe("16");
    expect(itemEl.shadowRoot!.querySelector("lustrous-badge")!.textContent).toBe("New");
    expect(header.shadowRoot!.querySelector(".leading-back")).not.toBeNull();
    expect(header.shadowRoot!.querySelector<HTMLElement>(".logo")!.hidden).toBe(true);

    // Inline rename commit & cancel
    const commits: string[] = [];
    const cancels = vi.fn();
    itemEl.addEventListener("lustrous-edit-commit", (e) => commits.push(e.detail.value));
    itemEl.addEventListener("lustrous-edit-cancel", cancels);

    itemEl.editing = true;
    await itemEl.updateComplete;
    const input = itemEl.shadowRoot!.querySelector<HTMLInputElement>("[part=edit-input]")!;
    expect(input).not.toBeNull();
    expect(itemEl.shadowRoot!.activeElement).toBe(input);

    await userEvent.keyboard("{Escape}");
    await itemEl.updateComplete;
    expect(cancels).toHaveBeenCalledTimes(1);
    expect(itemEl.editing).toBe(false);
    await expect.poll(() => itemEl.shadowRoot!.activeElement).toBe(row(itemEl));

    itemEl.editing = true;
    await itemEl.updateComplete;
    const input2 = itemEl.shadowRoot!.querySelector<HTMLInputElement>("[part=edit-input]")!;
    input2.value = "Updated Title";
    input2.dispatchEvent(new Event("input", { bubbles: true }));
    await userEvent.keyboard("{Enter}");
    await itemEl.updateComplete;
    expect(commits).toEqual(["Updated Title"]);
    expect(itemEl.editing).toBe(false);

    // Collapsed corner unread badge & leading-back collapse with focus handoff
    const backBtn = header.shadowRoot!.querySelector<LustrousSidebarIconButton>(".back-btn")!;
    const innerBack = backBtn.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
    innerBack.focus();
    innerBack.click();
    await Promise.all([sb.updateComplete, header.updateComplete, itemEl.updateComplete]);
    expect(sb.collapsed).toBe(true);
    expect(itemEl.shadowRoot!.querySelector(".collapsed-unread")).not.toBeNull();
    const expandBtn = header.shadowRoot!.querySelector<HTMLElement>(".toggle lustrous-sidebar-icon-button")!;
    await expect.poll(() => header.shadowRoot!.activeElement).toBe(expandBtn);
  });

  it("supports lustrous-sidebar-collapse 1fr<->0fr height collapse, inert/aria-hidden, and section/message collapse", async () => {
    const wrap = await fixture<HTMLElement>(`<div style="height: 600px; display: flex">
      <lustrous-sidebar label="Main">
        <lustrous-sidebar-header label="Studio"><button slot="actions">Find</button></lustrous-sidebar-header>
        <lustrous-sidebar-nav>
          <lustrous-sidebar-collapse id="exp-only">
            <div style="height: 40px; margin-block: 10px">Expanded block</div>
          </lustrous-sidebar-collapse>
          <lustrous-sidebar-collapse id="col-only" visible-when="collapsed">
            <lustrous-sidebar-item id="rail-item" icon="teamDashboard" label="Spaces" pinned></lustrous-sidebar-item>
          </lustrous-sidebar-collapse>
          <lustrous-sidebar-section id="sec" heading="Recent">
            <lustrous-sidebar-item label="One"></lustrous-sidebar-item>
          </lustrous-sidebar-section>
          <lustrous-sidebar-message id="msg" heading="Empty" description="No items yet."></lustrous-sidebar-message>
        </lustrous-sidebar-nav>
      </lustrous-sidebar>
    </div>`);
    const el = wrap.querySelector<LustrousSidebar>("lustrous-sidebar")!;
    const expOnly = wrap.querySelector<LustrousSidebarCollapse>("#exp-only")!;
    const colOnly = wrap.querySelector<LustrousSidebarCollapse>("#col-only")!;
    const railItem = wrap.querySelector<LustrousSidebarItem>("#rail-item")!;
    const sec = wrap.querySelector<LustrousSidebarSection>("#sec")!;
    const msg = wrap.querySelector<LustrousSidebarMessage>("#msg")!;
    await Promise.all([
      el.updateComplete,
      expOnly.updateComplete,
      colOnly.updateComplete,
      railItem.updateComplete,
      sec.updateComplete,
      msg.updateComplete,
    ]);

    const expInner = expOnly.shadowRoot!.querySelector<HTMLElement>(".inner")!;
    const colInner = colOnly.shadowRoot!.querySelector<HTMLElement>(".inner")!;
    expect(expInner.inert).toBe(false);
    expect(expInner.hasAttribute("aria-hidden")).toBe(false);
    await expect.poll(() => Math.round(expOnly.getBoundingClientRect().height)).toBe(60);

    expect(colInner.inert).toBe(true);
    expect(colInner.getAttribute("aria-hidden")).toBe("true");
    await expect.poll(() => Math.round(colOnly.getBoundingClientRect().height)).toBe(0);
    const railTrailing = railItem.shadowRoot!.querySelector<HTMLElement>(".trailing")!;
    expect(css(railTrailing, "visibility")).toBe("hidden");
    expect(css(railTrailing, "pointer-events")).toBe("none");

    el.collapsed = true;
    await Promise.all([el.updateComplete, expOnly.updateComplete, colOnly.updateComplete, sec.updateComplete, msg.updateComplete]);
    expect(expInner.inert).toBe(true);
    expect(expInner.getAttribute("aria-hidden")).toBe("true");
    expect(colInner.inert).toBe(false);
    expect(colInner.hasAttribute("aria-hidden")).toBe(false);
    await expect.poll(() => Math.round(expOnly.getBoundingClientRect().height)).toBe(0);
    await expect.poll(() => Math.round(sec.getBoundingClientRect().height)).toBe(0);
    await expect.poll(() => Math.round(msg.getBoundingClientRect().height)).toBe(0);
    await expect.poll(() => Math.round(colOnly.getBoundingClientRect().height)).toBe(36);
  });

  it("lustrous-sidebar-icon-button adapts across desktop, compact-panel, mobile, and collapsed states and supports aria-disabled", async () => {
    const wrap = await fixture<HTMLElement>(`<div style="height: 400px; display: flex">
      <lustrous-sidebar label="Main">
        <lustrous-sidebar-header label="Studio">
          <lustrous-sidebar-icon-button id="btn" slot="actions" icon="search" variant="tonal" badge aria-label="Search"></lustrous-sidebar-icon-button>
          <lustrous-sidebar-icon-button id="disabled-btn" slot="actions" icon="info" aria-disabled="true" aria-label="Info"></lustrous-sidebar-icon-button>
        </lustrous-sidebar-header>
      </lustrous-sidebar>
    </div>`);
    const el = wrap.querySelector<LustrousSidebar>("lustrous-sidebar")!;
    const btn = wrap.querySelector<LustrousSidebarIconButton>("#btn")!;
    const disabledBtn = wrap.querySelector<LustrousSidebarIconButton>("#disabled-btn")!;
    await Promise.all([el.updateComplete, btn.updateComplete, disabledBtn.updateComplete]);

    expect(Math.round(btn.getBoundingClientRect().width)).toBe(36);
    expect(Math.round(btn.shadowRoot!.querySelector("svg")!.getBoundingClientRect().width)).toBe(20);
    expect(css(btn.shadowRoot!.querySelector("[part=badge]")!, "top")).toBe("-4px");

    el.density = "compact-panel";
    await Promise.all([el.updateComplete, btn.updateComplete]);
    expect(Math.round(btn.getBoundingClientRect().width)).toBe(36);
    expect(Math.round(btn.getBoundingClientRect().height)).toBe(36);

    el.density = "mobile";
    await Promise.all([el.updateComplete, btn.updateComplete]);
    expect(Math.round(btn.getBoundingClientRect().width)).toBe(48);
    expect(Math.round(btn.shadowRoot!.querySelector("svg")!.getBoundingClientRect().width)).toBe(24);
    expect(css(btn.shadowRoot!.querySelector("[part=badge]")!, "top")).toBe("2px");

    el.collapsed = true;
    await Promise.all([el.updateComplete, btn.updateComplete]);
    expect(Math.round(btn.getBoundingClientRect().width)).toBe(32);
    expect(Math.round(btn.shadowRoot!.querySelector("svg")!.getBoundingClientRect().width)).toBe(20);
    expect(css(btn.shadowRoot!.querySelector("[part=badge]")!, "top")).toBe("-4px");

    // Consumer host CSS width/height override resizes the inner button.
    el.collapsed = false;
    el.density = "default";
    btn.style.width = "42px";
    btn.style.height = "38px";
    await Promise.all([el.updateComplete, btn.updateComplete]);
    const inner = btn.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(Math.round(inner.getBoundingClientRect().width)).toBe(42);
    expect(Math.round(inner.getBoundingClientRect().height)).toBe(38);

    // aria-disabled remains focusable and prevents default on click.
    const innerDisabled = disabledBtn.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(innerDisabled.getAttribute("aria-disabled")).toBe("true");
    expect(innerDisabled.disabled).toBe(false);
    let prevented = false;
    disabledBtn.addEventListener("click", (e) => {
      prevented = e.defaultPrevented;
    });
    innerDisabled.click();
    expect(prevented).toBe(true);
  });

  it("supports lustrous-sidebar as='div' landmark suppression, lustrous-sidebar-group nav landmark, and non-landmark section headers", async () => {
    const wrap = await fixture<HTMLElement>(`<div style="height: 400px; display: flex">
      <lustrous-sidebar label="Main" as="div">
        <lustrous-sidebar-header label="Studio"></lustrous-sidebar-header>
        <lustrous-sidebar-group id="plain"><lustrous-sidebar-item label="One"></lustrous-sidebar-item></lustrous-sidebar-group>
        <lustrous-sidebar-group id="blank" label="   "><lustrous-sidebar-item label="Two"></lustrous-sidebar-item></lustrous-sidebar-group>
        <lustrous-sidebar-group id="named" label="Quick actions"><lustrous-sidebar-item label="Three"></lustrous-sidebar-item></lustrous-sidebar-group>
        <lustrous-sidebar-section id="sec-plain" heading="Recent"><lustrous-sidebar-item label="Four"></lustrous-sidebar-item></lustrous-sidebar-section>
        <lustrous-sidebar-section id="sec-col" heading="Pinned" collapsible><lustrous-sidebar-item label="Five"></lustrous-sidebar-item></lustrous-sidebar-section>
      </lustrous-sidebar>
    </div>`);
    const el = wrap.querySelector<LustrousSidebar>("lustrous-sidebar")!;
    const header = wrap.querySelector<LustrousSidebarHeader>("lustrous-sidebar-header")!;
    const plain = wrap.querySelector<LustrousSidebarGroup>("#plain")!;
    const blank = wrap.querySelector<LustrousSidebarGroup>("#blank")!;
    const named = wrap.querySelector<LustrousSidebarGroup>("#named")!;
    const secPlain = wrap.querySelector<LustrousSidebarSection>("#sec-plain")!;
    const secCol = wrap.querySelector<LustrousSidebarSection>("#sec-col")!;
    await Promise.all([
      el.updateComplete,
      header.updateComplete,
      plain.updateComplete,
      blank.updateComplete,
      named.updateComplete,
      secPlain.updateComplete,
      secCol.updateComplete,
    ]);

    const internals = (el as unknown as { internals: ElementInternals }).internals;
    expect(internals.role).toBeNull();
    expect(internals.ariaLabel).toBeNull();
    expect(header.sidebarLandmarkRoot).toBe(false);

    // Subsequent updates while as="div" keep landmark role cleared.
    el.label = "Updated";
    el.collapsed = true;
    await el.updateComplete;
    expect(internals.role).toBeNull();
    expect(internals.ariaLabel).toBeNull();

    // Switching back to as="aside" restores landmark semantics.
    el.as = "aside";
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(internals.role).toBe("complementary");
    expect(internals.ariaLabel).toBe("Updated");
    expect(header.sidebarLandmarkRoot).toBe(true);

    expect(plain.shadowRoot!.querySelector("nav")).toBeNull();
    expect(plain.shadowRoot!.querySelector("div.group")).not.toBeNull();
    expect(blank.shadowRoot!.querySelector("nav")).toBeNull();
    expect(named.shadowRoot!.querySelector("nav")?.getAttribute("aria-label")).toBe("Quick actions");

    // No <header> or role="banner" inside sections.
    for (const root of [el, header.shadowRoot!, secPlain.shadowRoot!, secCol.shadowRoot!]) {
      expect(root.querySelector("header")).toBeNull();
      expect(root.querySelector('[role="banner"]')).toBeNull();
    }
    expect(secPlain.shadowRoot!.querySelector<HTMLElement>(".section-header")!.tagName).toBe("DIV");
    expect(secCol.shadowRoot!.querySelector<HTMLElement>(".section-header.collapsible")!.tagName).toBe("DIV");
  });

  it("header supports dismiss-variant='leading-menu', hide-logo, logo-label, mobile 44x44 brand link, anchorElement, and transparent collapsed toggle", async () => {
    const { el, wrap } = await make();
    const header = wrap.querySelector<LustrousSidebarHeader>("lustrous-sidebar-header")!;
    header.logoHref = "/home";
    header.logoLabel = "Studio workspace home";
    await header.updateComplete;

    expect(header.anchorElement).toBe(header.shadowRoot!.querySelector(".logo"));
    const brandLink = header.shadowRoot!.querySelector<HTMLAnchorElement>("a.brand")!;
    expect(brandLink.getAttribute("aria-label")).toBe("Studio workspace home");

    // Mobile expanded link reaches >= 44x44px touch target.
    el.density = "mobile";
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(Math.round(brandLink.getBoundingClientRect().height)).toBe(44);
    expect(Math.round(brandLink.getBoundingClientRect().width)).toBeGreaterThanOrEqual(44);
    el.density = "default";
    await Promise.all([el.updateComplete, header.updateComplete]);

    // Collapsed trailing toggle stays transparent at rest, becomes tonal with surface mask on hover/focus.
    el.collapsed = true;
    await Promise.all([el.updateComplete, header.updateComplete]);
    const toggleWrap = header.shadowRoot!.querySelector<HTMLElement>(".toggle")!;
    const toggleHost = toggleWrap.querySelector<LustrousSidebarIconButton>("lustrous-sidebar-icon-button")!;
    const toggleBtn = toggleHost.shadowRoot!.querySelector<HTMLButtonElement>("[part=button]")!;
    expect(toggleHost.variant).toBe("on-surface");
    expect(css(toggleWrap, "background-color")).toBe("rgba(0, 0, 0, 0)");
    await expect.poll(() => css(toggleBtn, "color")).toBe("rgba(0, 0, 0, 0)");

    await userEvent.hover(toggleWrap);
    await expect.poll(() => toggleHost.variant).toBe("tonal");
    expect(toggleWrap.classList.contains("collapsed-engaged")).toBe(true);
    await userEvent.hover(document.body, { position: { x: 1000, y: 10 } });
    await expect.poll(() => toggleHost.variant).toBe("on-surface");

    // hide-logo with trailing-close and leading-back, ignored on leading-menu.
    el.collapsed = false;
    header.hideLogo = true;
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(header.hasAttribute("hide-logo")).toBe(true);
    const expandedLogo = header.shadowRoot!.querySelector<HTMLElement>(".logo")!;
    expect(expandedLogo.hidden).toBe(true);
    expect(header.anchorElement).toBe(header.shadowRoot!.querySelector("[part=brand]"));

    el.collapsed = true;
    await Promise.all([el.updateComplete, header.updateComplete]);
    const collapsedLogo = header.shadowRoot!.querySelector<HTMLElement>(".logo")!;
    expect(collapsedLogo.hidden).toBe(false);
    expect(collapsedLogo.classList.contains("muted")).toBe(true);
    expect(collapsedLogo.querySelector("svg")).not.toBeNull();
    expect(header.anchorElement).toBe(collapsedLogo);

    el.collapsed = false;
    header.dismissVariant = "leading-back";
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(header.shadowRoot!.querySelector(".back-btn")).not.toBeNull();
    expect(header.shadowRoot!.querySelector<HTMLElement>(".logo")!.hidden).toBe(true);
    expect(header.anchorElement).toBe(header.shadowRoot!.querySelector("[part=brand]"));

    el.collapsed = true;
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(header.shadowRoot!.querySelector<HTMLElement>(".logo")!.hidden).toBe(false);
    expect(header.anchorElement).toBe(header.shadowRoot!.querySelector(".logo"));

    // leading-menu omits brand & trailing toggle and exposes persistent .leading-menu wrapper.
    el.collapsed = false;
    header.dismissVariant = "leading-menu";
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(header.shadowRoot!.querySelector("[part=brand]")).toBeNull();
    expect(header.shadowRoot!.querySelector(".toggle")).toBeNull();
    const leadingMenu = header.shadowRoot!.querySelector<HTMLElement>(".leading-menu")!;
    expect(header.anchorElement).toBe(leadingMenu);
    const menuBtn = leadingMenu.querySelector<LustrousSidebarIconButton>("lustrous-sidebar-icon-button")!;
    expect(menuBtn.icon).toBe("menu");
    expect(menuBtn.getAttribute("aria-expanded")).toBe("true");
    menuBtn.shadowRoot!.querySelector<HTMLButtonElement>("button")!.click();
    await Promise.all([el.updateComplete, header.updateComplete]);
    expect(el.collapsed).toBe(true);
    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");

    // Restoring trailing-close and hideLogo = false restores slotted logo.
    el.collapsed = false;
    header.dismissVariant = "trailing-close";
    header.hideLogo = false;
    await Promise.all([el.updateComplete, header.updateComplete]);
    const restoredLogo = header.shadowRoot!.querySelector<HTMLElement>(".logo")!;
    expect(restoredLogo.hidden).toBe(false);
    expect(restoredLogo.querySelector<HTMLSlotElement>('slot[name="logo"]')!.assignedElements()).toHaveLength(1);
    expect(header.anchorElement).toBe(restoredLogo);
  });

  it("section header-replacement forces folded sections open without mutating expanded and coordinates sticky top-scrim suppression", async () => {
    const { el, wrap } = await make();
    const scrollArea = wrap.querySelector("lustrous-sidebar-scroll-area")!;
    const scrollable = scrollArea.shadowRoot!.querySelector("lustrous-scrollable-box")!;
    const sec = wrap.querySelector<LustrousSidebarSection>("lustrous-sidebar-section")!;
    sec.collapsible = true;
    sec.expanded = false;
    sec.stickyHeaderReplacement = true;
    await Promise.all([sec.updateComplete, scrollArea.updateComplete]);

    const onToggle = vi.fn();
    sec.addEventListener("lustrous-toggle", onToggle);
    expect(sec.hasAttribute("data-lustrous-sticky-start")).toBe(false);
    expect(scrollable.getAttribute("scrim")).toBe("both");

    const bar = document.createElement("div");
    bar.slot = "header-replacement";
    bar.textContent = "2 selected";
    sec.append(bar);
    await Promise.all([sec.updateComplete, scrollArea.updateComplete]);

    const sectionEl = sec.shadowRoot!.querySelector("section")!;
    const replacementWrap = sec.shadowRoot!.querySelector<HTMLElement>(".header-replacement")!;
    expect(sec.shadowRoot!.querySelector(".section-header")).toBeNull();
    expect(sectionEl.hasAttribute("aria-labelledby")).toBe(false);
    expect(sectionEl.classList.contains("sticky-header")).toBe(true);
    expect(replacementWrap.hidden).toBe(false);
    expect(replacementWrap.classList.contains("sticky")).toBe(true);
    expect(sec.expanded).toBe(false);
    expect(onToggle).not.toHaveBeenCalled();
    const body = sec.shadowRoot!.querySelector<HTMLElement>("[part=body]")!;
    expect(body.inert).toBe(false);
    expect(body.classList.contains("folded")).toBe(false);
    expect(sec.hasAttribute("data-lustrous-sticky-start")).toBe(true);
    await expect.poll(() => scrollable.getAttribute("scrim")).toBe("end");
    await expect.poll(() => scrollable.scrollPaddingTop).toBeGreaterThan(0);

    // Collapsing clears sticky marker and restores scrim="both" and scrollPaddingTop.
    el.collapsed = true;
    await Promise.all([el.updateComplete, sec.updateComplete, scrollArea.updateComplete]);
    expect(sec.hasAttribute("data-lustrous-sticky-start")).toBe(false);
    await expect.poll(() => scrollable.getAttribute("scrim")).toBe("both");
    await expect.poll(() => scrollable.scrollPaddingTop).toBeUndefined();

    // Re-expanding reactivates sticky scrim suppression; removing restores folded state.
    el.collapsed = false;
    await Promise.all([el.updateComplete, sec.updateComplete, scrollArea.updateComplete]);
    await expect.poll(() => scrollable.getAttribute("scrim")).toBe("end");
    await expect.poll(() => scrollable.scrollPaddingTop).toBeGreaterThan(0);

    bar.remove();
    await Promise.all([sec.updateComplete, scrollArea.updateComplete]);
    expect(sec.shadowRoot!.querySelector(".section-header")).not.toBeNull();
    expect(sectionEl.getAttribute("aria-labelledby")).toBe("h");
    expect(sec.expanded).toBe(false);
    expect(body.inert).toBe(true);
    expect(sec.hasAttribute("data-lustrous-sticky-start")).toBe(false);
    await expect.poll(() => scrollable.getAttribute("scrim")).toBe("both");
    await expect.poll(() => scrollable.scrollPaddingTop).toBeUndefined();

    // Disconnecting a sticky section clears scrim suppression on the scroll area.
    sec.append(bar);
    await Promise.all([sec.updateComplete, scrollArea.updateComplete]);
    await expect.poll(() => scrollable.getAttribute("scrim")).toBe("end");
    await expect.poll(() => scrollable.scrollPaddingTop).toBeGreaterThan(0);
    sec.remove();
    await scrollArea.updateComplete;
    await expect.poll(() => scrollable.getAttribute("scrim")).toBe("both");
    await expect.poll(() => scrollable.scrollPaddingTop).toBeUndefined();
    expect(sec.hasAttribute("data-lustrous-sticky-start")).toBe(false);
  });

  it("item supports leading slot, tri-state pressed, inline/compact/inverse pill-badge, has-pending-icon, as='div', max-height='available', and trailing passthrough", async () => {
    const { el, item } = await make();
    const it = item("home");

    expect(it.shadowRoot!.querySelector<HTMLElement>(".pill-badge")!.hidden).toBe(true);

    // Leading slot
    const leadingWrap = it.shadowRoot!.querySelector<HTMLElement>(".leading")!;
    expect(leadingWrap.hidden).toBe(true);
    const lead = document.createElement("span");
    lead.slot = "leading";
    lead.textContent = "L";
    it.append(lead);
    await expect.poll(() => leadingWrap.hidden).toBe(false);
    const iconWrap = it.shadowRoot!.querySelector<HTMLElement>(".icon")!;
    const labelTrack = it.shadowRoot!.querySelector<HTMLElement>(".label-track")!;
    expect(leadingWrap.getAttribute("aria-hidden")).toBe("true");
    expect(iconWrap.compareDocumentPosition(leadingWrap) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(leadingWrap.compareDocumentPosition(labelTrack) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Tri-state pressed suppresses aria-current while preserving .active
    it.setAttribute("pressed", "");
    await it.updateComplete;
    expect(it.pressed).toBe(true);
    expect(row(it).getAttribute("aria-pressed")).toBe("true");
    expect(row(it).hasAttribute("aria-current")).toBe(false);
    expect(row(it).classList.contains("active")).toBe(true);

    it.setAttribute("pressed", "false");
    await it.updateComplete;
    expect(it.pressed).toBe(false);
    expect(row(it).getAttribute("aria-pressed")).toBe("false");

    it.removeAttribute("pressed");
    await it.updateComplete;
    expect(it.pressed).toBeUndefined();
    expect(row(it).hasAttribute("aria-pressed")).toBe(false);
    expect(row(it).getAttribute("aria-current")).toBe("page");

    // Suppressed on href link rows and nested-menu rows
    it.pressed = true;
    it.href = "/x";
    await it.updateComplete;
    expect(row(it).hasAttribute("aria-pressed")).toBe(false);
    it.href = undefined;
    it.items = [{ type: "action", label: "Sub" }];
    await it.updateComplete;
    expect(row(it).hasAttribute("aria-pressed")).toBe(false);
    expect(it.shadowRoot!.querySelector("lustrous-menu.nest")!.getAttribute("max-height")).toBe("available");
    it.items = undefined;
    it.pressed = undefined;

    // Inline compact inverse pill-badge wired into #badge-desc
    it.pillBadge = "Beta";
    it.badgePlacement = "inline";
    it.badgeSize = "compact";
    it.badgeVariant = "inverse";
    await it.updateComplete;
    expect(it.shadowRoot!.querySelector<HTMLElement>(".label-track")!.classList.contains("inline")).toBe(true);
    const pillWrap = it.shadowRoot!.querySelector<HTMLElement>(".pill-badge")!;
    expect(pillWrap.getAttribute("aria-hidden")).toBe("true");
    const badgeEl = pillWrap.querySelector("lustrous-badge")!;
    expect(badgeEl.getAttribute("size")).toBe("compact");
    expect(badgeEl.getAttribute("variant")).toBe("inverse");
    expect(it.shadowRoot!.getElementById("badge-desc")?.textContent).toBe("Beta");

    el.collapsed = true;
    await Promise.all([el.updateComplete, it.updateComplete]);
    expect(it.shadowRoot!.querySelector<HTMLElement>(".leading")!.hidden).toBe(true);
    expect(it.shadowRoot!.getElementById("badge-desc")).toBeNull();
    el.collapsed = false;
    await Promise.all([el.updateComplete, it.updateComplete]);

    // Pending row with icon applies .muted and data-pending="true"; without icon + has-pending-icon renders circular shimmer
    it.pending = true;
    await it.updateComplete;
    expect(row(it).getAttribute("data-pending")).toBe("true");
    expect(it.shadowRoot!.querySelector(".icon")!.classList.contains("muted")).toBe(true);
    expect(it.shadowRoot!.getElementById("badge-desc")).toBeNull();
    it.icon = undefined;
    it.hasPendingIcon = true;
    await it.updateComplete;
    expect(it.shadowRoot!.querySelector(".icon .glimmer.pending-icon")).not.toBeNull();

    // Non-interactive as="div" mode
    it.as = "div";
    it.pressed = true;
    it.actions = [{ type: "action", label: "Delete" }];
    it.items = [{ type: "action", label: "Sub" }];
    it.editing = true;
    await it.updateComplete;
    const divRow = row(it);
    expect(divRow.tagName).toBe("DIV");
    expect(divRow.classList.contains("state-layer")).toBe(false);
    expect(divRow.classList.contains("focus-ring")).toBe(false);
    expect(divRow.classList.contains("active")).toBe(true);
    expect(css(divRow, "cursor")).toBe("default");
    expect(divRow.getAttribute("data-pending")).toBe("true");
    expect(divRow.hasAttribute("aria-label")).toBe(false);
    expect(divRow.hasAttribute("aria-current")).toBe(false);
    expect(divRow.hasAttribute("aria-pressed")).toBe(false);
    expect(it.shadowRoot!.querySelector("lustrous-tooltip.row-tip")).toBeNull();
    expect(it.shadowRoot!.querySelector("lustrous-menu.nest")).toBeNull();
    expect(it.shadowRoot!.querySelector("lustrous-icon-button.overflow")).toBeNull();
    expect(it.shadowRoot!.querySelector("[part=edit-input]")).toBeNull();

    let clicks = 0;
    it.addEventListener("click", () => clicks++);
    divRow.click();
    expect(clicks).toBe(0);

    it.setAttribute("role", "status");
    await it.updateComplete;
    expect(row(it).getAttribute("aria-label")).toBe("Overview");

    // Trailing passthrough when neither actions nor labelled badge is present
    const recent = item("recent");
    const trailing = recent.shadowRoot!.querySelector<HTMLElement>(".trailing")!;
    expect(trailing.classList.contains("passthrough")).toBe(true);
    expect(css(trailing, "pointer-events")).toBe("none");
    recent.badgeLabel = "Unread";
    await recent.updateComplete;
    expect(trailing.classList.contains("passthrough")).toBe(false);
  });

  it("item emits deduplicated lustrous-actions-open-change and lustrous-items-open-change across toggle, collapse, and mutual exclusion", async () => {
    const { el, item } = await make();
    const docs = item("docs");
    docs.href = undefined;
    docs.actions = [
      { type: "action", label: "Copy" },
      { type: "action", label: "Rename", onClick: () => (docs.editing = true) },
    ];
    docs.items = [{ type: "action", label: "Subpage" }];
    await docs.updateComplete;

    const actionEvents: boolean[] = [];
    const itemEvents: boolean[] = [];
    docs.addEventListener("lustrous-actions-open-change", (e) => actionEvents.push(e.detail.open));
    docs.addEventListener("lustrous-items-open-change", (e) => itemEvents.push(e.detail.open));

    const overflow = docs.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.overflow")!;
    expect(overflow.getAttribute("aria-haspopup")).toBe("menu");
    expect(overflow.getAttribute("aria-expanded")).toBe("false");
    expect(docs.shadowRoot!.querySelector("lustrous-menu.actions")).toBeNull();

    // Real pointer click opens and closes cleanly
    await userEvent.click(overflow);
    await docs.updateComplete;
    expect(docs.shadowRoot!.querySelector("lustrous-menu.actions")).not.toBeNull();
    expect(overflow.getAttribute("aria-expanded")).toBe("true");
    expect(actionEvents).toEqual([true]);

    await userEvent.click(overflow);
    await docs.updateComplete;
    expect(overflow.getAttribute("aria-expanded")).toBe("false");
    expect(actionEvents).toEqual([true, false]);

    // ArrowDown opens, sidebar collapse auto-closes once
    overflow.focus();
    await userEvent.keyboard("{ArrowDown}");
    await docs.updateComplete;
    expect(actionEvents).toEqual([true, false, true]);

    el.collapsed = true;
    await Promise.all([el.updateComplete, docs.updateComplete]);
    expect(actionEvents).toEqual([true, false, true, false]);

    // Re-expand, open actions, then open nested menu -> mutual exclusion closes actions once
    el.collapsed = false;
    await Promise.all([el.updateComplete, docs.updateComplete]);
    overflow.focus();
    await userEvent.keyboard("{ArrowUp}");
    await docs.updateComplete;
    expect(actionEvents).toEqual([true, false, true, false, true]);

    row(docs).click();
    await docs.updateComplete;
    await expect.poll(() => itemEvents).toEqual([true]);
    expect(actionEvents).toEqual([true, false, true, false, true, false]);

    // Clearing items closes nest once; clearing actions unmounts lazy menu
    docs.items = [];
    docs.actions = [];
    await docs.updateComplete;
    expect(itemEvents).toEqual([true, false]);
    expect(docs.shadowRoot!.querySelector("lustrous-menu.actions")).toBeNull();
  });

  it("lazy actions menu restores focus to overflow on keyboard Enter and focuses edit-input when Rename enters editing", async () => {
    const { item } = await make();
    const docs = item("docs");
    docs.href = undefined;
    docs.actions = [
      { type: "action", label: "Copy" },
      { type: "action", label: "Rename", onClick: () => (docs.editing = true) },
    ];
    await docs.updateComplete;

    const overflow = docs.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.overflow")!;
    overflow.focus();
    await userEvent.keyboard("{ArrowDown}");
    await docs.updateComplete;
    const menu = docs.shadowRoot!.querySelector<HTMLElement & { updateComplete: Promise<boolean> }>("lustrous-menu.actions")!;
    await menu.updateComplete;
    await userEvent.keyboard("{Enter}");
    await Promise.all([menu.updateComplete, docs.updateComplete]);
    await expect.poll(() => docs.shadowRoot!.activeElement).toBe(overflow);

    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await Promise.all([menu.updateComplete, docs.updateComplete]);
    const editInput = docs.shadowRoot!.querySelector<HTMLInputElement>("[part=edit-input]")!;
    expect(editInput).not.toBeNull();
    await expect.poll(() => docs.shadowRoot!.activeElement).toBe(editInput);
  });

  it("lustrous-sidebar-message isolates plain-string heading and description in <bdi> while leaving slotted heading untouched", async () => {
    const wrap = await fixture<HTMLElement>(`<lustrous-sidebar label="Main">
      <lustrous-sidebar-message id="plain" heading="שלום עולם!" description="Check connection."></lustrous-sidebar-message>
      <lustrous-sidebar-message id="slotted" description="שלום עולם!"><span slot="heading" id="custom-h">Custom heading</span></lustrous-sidebar-message>
      <lustrous-sidebar-message id="desc-only" description="Only body"></lustrous-sidebar-message>
    </lustrous-sidebar>`);
    const plain = wrap.querySelector<LustrousSidebarMessage>("#plain")!;
    const slotted = wrap.querySelector<LustrousSidebarMessage>("#slotted")!;
    const descOnly = wrap.querySelector<LustrousSidebarMessage>("#desc-only")!;
    await Promise.all([plain.updateComplete, slotted.updateComplete, descOnly.updateComplete]);

    expect(descOnly.shadowRoot!.querySelector<HTMLElement>(".heading")!.hidden).toBe(true);

    const headingBdi = plain.shadowRoot!.querySelector("slot[name=heading] > bdi")!;
    expect(headingBdi.getAttribute("dir")).toBe("rtl");
    expect(headingBdi.textContent).toBe("שלום עולם!");
    const descBdi = plain.shadowRoot!.querySelector(".description > bdi")!;
    expect(descBdi.getAttribute("dir")).toBe("ltr");
    expect(descBdi.textContent).toBe("Check connection.");

    const slottedHeading = wrap.querySelector("#custom-h")!;
    expect(slottedHeading.parentElement).toBe(slotted);
    expect(slotted.shadowRoot!.querySelector("slot[name=heading]")!.querySelector("bdi")).toBeNull();
    expect(slotted.shadowRoot!.querySelector(".description > bdi")?.getAttribute("dir")).toBe("rtl");
  });

  it("lustrous-sidebar-drawer forwards dialogRole, stamps data-lustrous-sidebar-drawer & prose reset, supports returnFocus=false, and fires lustrous-open-change-complete", async () => {
    const wrap = await fixture<HTMLElement>(`<lustrous-prose-direction-scope>
      <div>
        <button id="opener">Open menu</button>
        <textarea id="composer" aria-label="Composer"></textarea>
        <lustrous-prose-text>שלום עולם זה משפט בעברית</lustrous-prose-text>
        <lustrous-sidebar-drawer label="Navigation" dialog-role="alertdialog">
          <lustrous-prose-text id="drawer-prose">123</lustrous-prose-text>
        </lustrous-sidebar-drawer>
      </div>
    </lustrous-prose-direction-scope>`);
    const opener = wrap.querySelector<HTMLButtonElement>("#opener")!;
    const composer = wrap.querySelector<HTMLTextAreaElement>("#composer")!;
    const drawer = wrap.querySelector<LustrousSidebarDrawer>("lustrous-sidebar-drawer")!;
    const drawerProse = wrap.querySelector<HTMLElement>("#drawer-prose")!;
    await drawer.updateComplete;

    const dialog = drawer.shadowRoot!.querySelector<HTMLDialogElement>("dialog")!;
    expect(dialog.getAttribute("role")).toBe("alertdialog");
    expect(dialog.hasAttribute("data-lustrous-sidebar-drawer")).toBe(true);
    expect(dialog.getAttribute("data-lustrous-sidebar-drawer")).toBe("");
    expect(dialog.hasAttribute("data-lustrous-prose-direction-reset")).toBe(true);
    expect(dialog.hasAttribute("aria-modal")).toBe(false);
    await expect.poll(() => drawerProse.getAttribute("dir")).toBe("ltr");

    const events: boolean[] = [];
    drawer.addEventListener("lustrous-open-change-complete", (e) => events.push(e.detail.open));

    // Normal motion open + close emits lustrous-open-change-complete once each.
    drawer.open = true;
    await drawer.updateComplete;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    await expect.poll(() => events, { timeout: 1500 }).toEqual([true]);

    drawer.open = false;
    await drawer.updateComplete;
    await expect.poll(() => events, { timeout: 1500 }).toEqual([true, false]);
    expect(dialog.open).toBe(false);
    expect(dialog.hasAttribute("aria-modal")).toBe(false);

    // Reduced motion + returnFocus = false suppression.
    const origMatchMedia = window.matchMedia;
    window.matchMedia = ((q: string) =>
      ({
        matches: q.includes("prefers-reduced-motion"),
        media: q,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList) as typeof window.matchMedia;
    try {
      events.length = 0;
      opener.focus();
      drawer.returnFocus = false;
      drawer.open = true;
      await drawer.updateComplete;
      expect(events).toEqual([true]);

      drawer.addEventListener(
        "lustrous-open-change-complete",
        (e) => {
          if (!e.detail.open) composer.focus();
        },
        { once: true },
      );
      drawer.open = false;
      await drawer.updateComplete;
      expect(events).toEqual([true, false]);
      expect(document.activeElement).toBe(composer);
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });

  it("inline rename capture-phase Escape inside a drawer cancels editing without closing the drawer", async () => {
    try {
      await setViewport(400, 800);
      const wrap = await fixture<HTMLElement>(`<div>
        <lustrous-sidebar-drawer open label="Side navigation">
          <lustrous-sidebar label="Main">
            <lustrous-sidebar-header label="Studio"></lustrous-sidebar-header>
            <lustrous-sidebar-nav>
              <lustrous-sidebar-item id="chat" icon="docs" label="Q4 roadmap"></lustrous-sidebar-item>
            </lustrous-sidebar-nav>
          </lustrous-sidebar>
        </lustrous-sidebar-drawer>
      </div>`);
      const drawer = wrap.querySelector<LustrousSidebarDrawer>("lustrous-sidebar-drawer")!;
      const chat = wrap.querySelector<LustrousSidebarItem>("#chat")!;
      await Promise.all([drawer.updateComplete, chat.updateComplete]);

      const cancels = vi.fn();
      chat.addEventListener("lustrous-edit-cancel", cancels);
      chat.editing = true;
      await chat.updateComplete;

      await userEvent.keyboard("{Escape}");
      await chat.updateComplete;
      expect(cancels).toHaveBeenCalledTimes(1);
      expect(chat.editing).toBe(false);
      expect(drawer.open).toBe(true);
      await expect.poll(() => chat.shadowRoot!.activeElement).toBe(row(chat));
    } finally {
      await setViewport(1200, 800);
    }
  });
});
