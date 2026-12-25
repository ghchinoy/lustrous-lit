import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import "../lustrous-icon-button/lustrous-icon-button.js";
import "../lustrous-modal/lustrous-modal.js";
import type { LustrousSidePanel } from "./lustrous-side-panel.js";
import "./lustrous-side-panel.js";

const aside = (el: LustrousSidePanel) => el.shadowRoot!.querySelector<HTMLElement>("aside");
const card = (el: LustrousSidePanel) => el.shadowRoot!.querySelector<HTMLElement>("[part=card]")!;
const status = (el: LustrousSidePanel) => el.shadowRoot!.querySelector<HTMLElement>("[role=status]")!;

async function layout(attrs = "") {
  const wrap = await fixture<HTMLElement>(`<div style="height: 400px; display: grid; grid-template-columns: 1fr 320px">
    <main><button id="opener">Open</button><input id="composer" aria-label="Composer" /></main>
    <lustrous-side-panel label="Inspector" ${attrs}>
      <div slot="header"><h2>Inspector</h2><button id="close">Close</button></div>
      <p>Body</p>
    </lustrous-side-panel>
  </div>`);
  const el = wrap.querySelector<LustrousSidePanel>("lustrous-side-panel")!;
  el.addEventListener("lustrous-close-request", (e) => {
    if (e.target === el) el.open = false;
  });
  await el.updateComplete;
  return {
    el,
    wrap,
    opener: wrap.querySelector<HTMLButtonElement>("#opener")!,
    composer: wrap.querySelector<HTMLInputElement>("#composer")!,
  };
}

describe("lustrous-side-panel", () => {
  it("stays hidden when closed and renders an aside landmark card when open", async () => {
    const { el } = await layout();
    expect(css(el, "display")).toBe("none");
    expect(aside(el)).toBeNull();

    el.open = true;
    await el.updateComplete;
    expect(aside(el)!.getAttribute("aria-label")).toBe("Inspector");
    expect(aside(el)!.getAttribute("part")).toBe("aside panel");
    expect(css(card(el), "border-top-left-radius")).toBe("28px");
    expect(css(card(el), "margin-top")).toBe("12px");
  });

  it("handles focus-on-open, Escape in split vs takeover, and polite announcements", async () => {
    const { el, opener, composer } = await layout(`focus-on-open`);
    opener.focus();
    el.open = true;
    await el.updateComplete;
    expect(el.shadowRoot!.activeElement).toBe(aside(el));
    expect(status(el).textContent).toBe("");

    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.open).toBe(false);
    expect(document.activeElement).toBe(opener);

    // Split mode ignores Escape when focus is outside; takeover handles Escape from anywhere.
    const onClose = vi.fn();
    el.addEventListener("lustrous-close-request", onClose);
    el.focusOnOpen = false;
    el.announcement = "Inspector ready";
    composer.focus();
    el.open = true;
    await el.updateComplete;
    expect(status(el).textContent).toBe("Inspector ready");

    await userEvent.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();

    el.presentation = "takeover";
    await el.updateComplete;
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("yields Escape while a modal opened on top is active", async () => {
    const { el } = await layout(`open presentation="takeover"`);
    const modal = document.createElement("lustrous-modal") as HTMLElement & {
      open: boolean;
      updateComplete: Promise<unknown>;
    };
    modal.setAttribute("label", "Nested modal");
    modal.innerHTML = `<button>Inside modal</button>`;
    el.append(modal);
    modal.open = true;
    await modal.updateComplete;

    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(modal.open).toBe(false);
    expect(el.open).toBe(true);
    modal.remove();
  });

  it("supports framing attributes (border, shadow, margin, border-radius, scrollable, scrim) and close-on-escape=false", async () => {
    const { el } = await layout(
      'open focus-on-open close-on-escape="false" border="false" shadow="2" margin="l" border-radius="m" scrim="none" scrollable="false"',
    );
    expect(el.closeOnEscape).toBe(false);
    expect(css(card(el), "border-top-width")).toBe("0px");
    expect(css(card(el), "box-shadow")).not.toBe("none");
    expect(css(card(el), "margin-top")).toBe("16px");
    expect(css(card(el), "border-top-left-radius")).toBe("10px");
    expect(el.shadowRoot!.querySelector("lustrous-scrollable-box")).toBeNull();

    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.open).toBe(true);

    el.presentation = "takeover";
    el.scrollable = true;
    await el.updateComplete;
    expect(css(card(el), "border-top-left-radius")).toBe("0px");
    expect(el.shadowRoot!.querySelector("lustrous-scrollable-box")!.getAttribute("scrim")).toBe("none");
  });

  it("does not treat an exiting modal dialog (data-ending-style) as blocking Escape", async () => {
    const { el } = await layout("open focus-on-open");
    const modal = document.createElement("lustrous-modal") as HTMLElement & {
      open: boolean;
      updateComplete: Promise<unknown>;
    };
    modal.innerHTML = `<button>Inside modal</button>`;
    el.append(modal);
    modal.open = true;
    await modal.updateComplete;
    modal.open = false;
    await modal.updateComplete;
    const innerDialog = modal.shadowRoot!.querySelector("dialog")!;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(innerDialog.matches(":modal")).toBe(true);
      expect(innerDialog.hasAttribute("data-ending-style")).toBe(true);
    }
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(el.open).toBe(false);
    modal.remove();
  });

  it("supports root-tag='div' with optional panel-role, omitting aria-label when unroled and preserving part='aside panel'", async () => {
    // Default root-tag="aside" ignores panel-role and keeps aria-label.
    const defaultAside = await layout(`open panel-role="region"`);
    const asideEl = defaultAside.el.shadowRoot!.querySelector<HTMLElement>("[part~=panel]")!;
    expect(asideEl.tagName).toBe("ASIDE");
    expect(asideEl.getAttribute("part")).toBe("aside panel");
    expect(asideEl.hasAttribute("role")).toBe(false);
    expect(asideEl.getAttribute("aria-label")).toBe("Inspector");

    // root-tag="div" without panel-role renders non-landmark div without aria-label and focuses on open.
    const { el, opener } = await layout(`root-tag="div" focus-on-open`);
    opener.focus();
    el.open = true;
    await el.updateComplete;
    const panelDiv = el.shadowRoot!.querySelector<HTMLElement>(".panel")!;
    expect(panelDiv.tagName).toBe("DIV");
    expect(el.shadowRoot!.querySelector("aside")).toBeNull();
    expect(panelDiv.getAttribute("part")).toBe("aside panel");
    expect(panelDiv.hasAttribute("role")).toBe(false);
    expect(panelDiv.hasAttribute("aria-label")).toBe(false);
    expect(el.shadowRoot!.activeElement).toBe(panelDiv);

    // Swapping panel-role updates role & aria-label in-place without remounting.
    el.panelRole = "complementary";
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".panel")).toBe(panelDiv);
    expect(panelDiv.getAttribute("role")).toBe("complementary");
    expect(panelDiv.getAttribute("aria-label")).toBe("Inspector");

    el.panelRole = "main";
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".panel")).toBe(panelDiv);
    expect(panelDiv.getAttribute("role")).toBe("main");
    expect(panelDiv.getAttribute("aria-label")).toBe("Inspector");

    el.panelRole = "region";
    await el.updateComplete;
    expect(panelDiv.getAttribute("role")).toBe("region");
    expect(panelDiv.getAttribute("aria-label")).toBe("Inspector");

    el.panelRole = undefined;
    await el.updateComplete;
    expect(panelDiv.hasAttribute("role")).toBe(false);
    expect(panelDiv.hasAttribute("aria-label")).toBe(false);

    // Automatic open with root-tag="div" still announces label politely.
    const auto = await layout(`root-tag="div"`);
    auto.el.open = true;
    await auto.el.updateComplete;
    expect(status(auto.el).textContent).toBe("Inspector");
  });

  it("defaults focus-on-open to enabled in takeover mode, suppresses duplicate speech, and supports focus-on-open='false' opt-out", async () => {
    // Takeover without focus-on-open moves focus to .panel and suppresses live status speech.
    const takeover = await layout(`presentation="takeover" announcement="Inspector ready"`);
    takeover.opener.focus();
    takeover.el.open = true;
    await takeover.el.updateComplete;
    expect(takeover.el.shadowRoot!.activeElement).toBe(aside(takeover.el));
    expect(status(takeover.el).textContent).toBe("");

    await userEvent.keyboard("{Escape}");
    await takeover.el.updateComplete;
    expect(takeover.el.open).toBe(false);
    expect(document.activeElement).toBe(takeover.opener);

    // Explicit focus-on-open="false" opts out in takeover mode and preserves polite announcement.
    const optOut = await layout(`presentation="takeover" focus-on-open="false" announcement="Inspector ready"`);
    expect(optOut.el.focusOnOpen).toBe(false);
    optOut.composer.focus();
    optOut.el.open = true;
    await optOut.el.updateComplete;
    expect(document.activeElement).toBe(optOut.composer);
    expect(status(optOut.el).textContent).toBe("Inspector ready");

    // Split mode continues defaulting to unfocused with polite live announcement.
    const split = await layout(`presentation="split" announcement="Split inspector ready"`);
    split.composer.focus();
    split.el.open = true;
    await split.el.updateComplete;
    expect(document.activeElement).toBe(split.composer);
    expect(status(split.el).textContent).toBe("Split inspector ready");
  });

  it("handles Escape without walking document or shadow roots with querySelectorAll('*') on ineligible panels", async () => {
    const { el, composer } = await layout(`presentation="split"`);
    el.open = true;
    await el.updateComplete;

    const docSpy = vi.spyOn(Document.prototype, "querySelectorAll");
    const srSpy = vi.spyOn(ShadowRoot.prototype, "querySelectorAll");
    try {
      composer.focus();
      await userEvent.keyboard("{Escape}");
      await el.updateComplete;
      expect(el.open).toBe(true);
      expect(docSpy.mock.calls.filter(([sel]) => sel === "*")).toHaveLength(0);
      expect(srSpy.mock.calls.filter(([sel]) => sel === "*")).toHaveLength(0);
    } finally {
      docSpy.mockRestore();
      srSpy.mockRestore();
    }
  });
});
