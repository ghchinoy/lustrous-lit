import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import "../lustrous-button/lustrous-button.js";
import "../lustrous-icon-button/lustrous-icon-button.js";
import "../lustrous-image/lustrous-image.js";
import "../lustrous-tooltip/lustrous-tooltip.js";
import type { LustrousModal } from "./lustrous-modal.js";
import "./lustrous-modal.js";

const dlg = (el: LustrousModal) => el.shadowRoot!.querySelector("dialog")!;

const waitComplete = (el: LustrousModal, expected: boolean) =>
  new Promise<void>((resolve) => {
    const handler = (e: Event) => {
      if (e.target !== el) return;
      if ((e as CustomEvent<{ open: boolean }>).detail.open !== expected) return;
      el.removeEventListener("lustrous-open-change-complete", handler);
      resolve();
    };
    el.addEventListener("lustrous-open-change-complete", handler);
  });

const closeAndWait = async (el: LustrousModal) => {
  const done = waitComplete(el, false);
  el.open = false;
  await el.updateComplete;
  await done;
};

async function make(attrs = "") {
  const wrap = await fixture<HTMLElement>(`<div>
    <button id="outside">Outside</button>
    <lustrous-modal label="Search" ${attrs}>
      <button slot="trigger" id="trigger">Open</button>
      <div class="surface" style="width: 300px; padding: 16px; background: white">
        <input id="q" aria-label="Query" />
        <button id="done">Done</button>
      </div>
    </lustrous-modal>
  </div>`);
  const el = wrap.querySelector<LustrousModal>("lustrous-modal")!;
  await el.updateComplete;
  return { el, wrap, trigger: wrap.querySelector<HTMLButtonElement>("#trigger")! };
}

describe("lustrous-modal", () => {
  it("opens from trigger click, sets aria-modal only while open, and closes on Escape", async () => {
    const { el, trigger, wrap } = await make();
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);

    const onClose = vi.fn();
    el.addEventListener("lustrous-close-request", (e) => onClose(e.detail.reason));

    trigger.focus();
    await userEvent.click(trigger);
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(dlg(el).open).toBe(true);
    expect(dlg(el).matches(":modal")).toBe(true);
    expect(dlg(el).getAttribute("aria-modal")).toBe("true");
    expect(dlg(el).getAttribute("aria-label")).toBe("Search");
    expect(document.activeElement).toBe(wrap.querySelector("#q"));
    expect(document.documentElement.style.overflow).toBe("hidden");

    const closed = waitComplete(el, false);
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(onClose).toHaveBeenCalledWith("escape");
    expect(el.open).toBe(false);
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);
    await closed;
    expect(dlg(el).open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.activeElement).toBe(trigger);
  });

  it("supports full-screen fade-only presentation, dialog-role, and finalFocus resolvers", async () => {
    const { el, wrap, trigger } = await make(`full-screen dialog-role="alertdialog"`);
    const outside = wrap.querySelector<HTMLButtonElement>("#outside")!;
    expect(dlg(el).getAttribute("role")).toBe("alertdialog");
    const viewport = el.shadowRoot!.querySelector<HTMLElement>("[part=viewport]")!;
    expect(css(viewport, "padding-top")).toBe("0px");

    el.setAttribute("padding", "l");
    await el.updateComplete;
    expect(css(viewport, "padding-top")).toBe("16px");

    // returnFocus = false suppresses restoration.
    const opened = waitComplete(el, true);
    trigger.focus();
    el.returnFocus = false;
    expect(el.finalFocus).toBe(false);
    el.open = true;
    await el.updateComplete;
    await opened;
    await closeAndWait(el);
    expect(document.activeElement).not.toBe(trigger);

    // finalFocus callback returning undefined suppresses restoration.
    trigger.focus();
    el.finalFocus = () => undefined;
    el.open = true;
    await el.updateComplete;
    await closeAndWait(el);
    expect(document.activeElement).not.toBe(trigger);

    // finalFocus callback returning a connected element focuses it.
    el.finalFocus = () => outside;
    el.open = true;
    await el.updateComplete;
    await closeAndWait(el);
    expect(document.activeElement).toBe(outside);

    // finalFocus callback returning a disconnected element falls back to previous focus / trigger.
    const detached = document.createElement("button");
    trigger.focus();
    el.finalFocus = () => detached;
    el.open = true;
    await el.updateComplete;
    await closeAndWait(el);
    expect(document.activeElement).toBe(trigger);

    // Callback that calls trigger.focus() and returns undefined keeps focus on trigger.
    trigger.focus();
    el.returnFocus = () => {
      trigger.focus();
      return undefined;
    };
    el.open = true;
    await el.updateComplete;
    await closeAndWait(el);
    expect(document.activeElement).toBe(trigger);
  });

  it("handles rapid open -> close -> open interruption, suppresses non-Escape input while exiting, and includes reduced-transparency fallback", async () => {
    const { el, wrap } = await make("scrim-blur");
    const events: boolean[] = [];
    el.addEventListener("lustrous-open-change-complete", (e) => {
      if (e.target === el) events.push(e.detail.open);
    });
    const doneBtn = wrap.querySelector<HTMLButtonElement>("#done")!;
    const clicks = vi.fn();
    doneBtn.addEventListener("click", clicks);

    el.open = true;
    await el.updateComplete;
    el.open = false;
    await el.updateComplete;

    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(dlg(el).hasAttribute("data-ending-style")).toBe(true);
      doneBtn.click();
      expect(clicks).not.toHaveBeenCalled();

      // Reopen mid-exit must not throw or emit a stale close completion.
      el.open = true;
      await el.updateComplete;
      expect(dlg(el).open).toBe(true);
      expect(dlg(el).hasAttribute("data-ending-style")).toBe(false);
      await expect.poll(() => events).toEqual([true]);
    } else {
      el.open = true;
      await el.updateComplete;
    }

    await closeAndWait(el);
    expect(dlg(el).open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(events).toEqual([true, false]);
    }

    const modalCss = [...el.shadowRoot!.adoptedStyleSheets]
      .flatMap((s) => [...s.cssRules])
      .map((r) => r.cssText)
      .join("\n");
    expect(modalCss).toContain("prefers-reduced-transparency: reduce");
    expect(modalCss).toContain("prefers-reduced-motion: reduce");
    expect(modalCss).toContain("dialog[data-ending-style] .viewport");
  });

  it("ignores Escape when event.defaultPrevented is already set by a nested popup", async () => {
    const { el, wrap } = await make("open");
    const input = wrap.querySelector<HTMLInputElement>("#q")!;
    const onClose = vi.fn();
    el.addEventListener("lustrous-close-request", onClose);

    let popupOpen = true;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && popupOpen) {
        popupOpen = false;
        e.preventDefault();
      }
    });

    input.focus();
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(popupOpen).toBe(false);
    expect(el.open).toBe(true);
    expect(dlg(el).open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    // Synthetic Escape with preventDefault() + stopPropagation() also stays open.
    input.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { once: true },
    );
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    // Next unconsumed Escape closes normally.
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(el.open).toBe(false);
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("supports keep-mounted: preserves light-DOM state while hidden and omits aria-modal when closed or closing", async () => {
    const { el, wrap } = await make("keep-mounted");
    const input = wrap.querySelector<HTMLInputElement>("#q")!;
    expect(el.keepMounted).toBe(true);
    expect(el.hasAttribute("keep-mounted")).toBe(true);
    expect(dlg(el).open).toBe(false);
    expect(dlg(el).checkVisibility()).toBe(false);
    expect(input.isConnected).toBe(true);
    expect(input.checkVisibility()).toBe(false);
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);

    el.open = true;
    await el.updateComplete;
    expect(dlg(el).open).toBe(true);
    expect(dlg(el).getAttribute("aria-modal")).toBe("true");
    expect(dlg(el).checkVisibility()).toBe(true);
    input.value = "in-flight state";

    const done = waitComplete(el, false);
    el.open = false;
    await el.updateComplete;
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);
    await done;

    expect(dlg(el).open).toBe(false);
    expect(dlg(el).checkVisibility()).toBe(false);
    expect(input.checkVisibility()).toBe(false);
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);
    expect(wrap.querySelector("#q")).toBe(input);
    expect(input.value).toBe("in-flight state");

    el.keepMounted = false;
    el.open = true;
    await el.updateComplete;
    expect(el.hasAttribute("keep-mounted")).toBe(false);
    expect(dlg(el).open).toBe(true);
    expect(dlg(el).getAttribute("aria-modal")).toBe("true");
    expect(input.value).toBe("in-flight state");
    await closeAndWait(el);
  });

  it("keeps nested modals open simultaneously and clears open state cleanly on disconnect", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-modal id="outer" label="Outer" open>
          <div>
            Outer
            <lustrous-modal id="inner" label="Inner" open>
              <div>Inner</div>
            </lustrous-modal>
          </div>
        </lustrous-modal>
      </div>
    `);
    const outer = wrap.querySelector<LustrousModal>("#outer")!;
    const inner = wrap.querySelector<LustrousModal>("#inner")!;
    await outer.updateComplete;
    await inner.updateComplete;
    expect(dlg(outer).matches(":modal")).toBe(true);
    expect(dlg(inner).matches(":modal")).toBe(true);
    await closeAndWait(inner);
    expect(dlg(outer).open).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");

    // Disconnect while open releases scroll lock and clears dialog open state.
    outer.remove();
    expect(dlg(outer).open).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    wrap.append(outer);
    await outer.updateComplete;
    expect(dlg(outer).matches(":modal")).toBe(true);
    await closeAndWait(outer);
  });

  it("upgrades non-interactive modal triggers for keyboard activation, restores focus on close, and cleans up on rebind", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-modal label="Preview">
          <lustrous-image
            slot="trigger"
            id="img-trigger"
            src="data:image/gif;base64,R0lGODlhAQABAAAAACw="
            alt="Alpine ridge preview"
          ></lustrous-image>
          <div>
            <button id="inside">Close inside</button>
          </div>
        </lustrous-modal>
      </div>
    `);
    const el = wrap.querySelector<LustrousModal>("lustrous-modal")!;
    const imgTrigger = wrap.querySelector<HTMLElement>("#img-trigger")!;
    await el.updateComplete;

    expect(imgTrigger.getAttribute("tabindex")).toBe("0");
    expect(imgTrigger.getAttribute("role")).toBe("button");
    expect(imgTrigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(imgTrigger.getAttribute("aria-label")).toBe("Alpine ridge preview");

    // Enter activates the modal and Escape restores focus to the upgraded trigger.
    imgTrigger.focus();
    expect(document.activeElement).toBe(imgTrigger);
    await userEvent.keyboard("{Enter}");
    await el.updateComplete;
    expect(el.open).toBe(true);
    expect(document.activeElement).toBe(wrap.querySelector("#inside"));

    const closed1 = waitComplete(el, false);
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    await closed1;
    expect(document.activeElement).toBe(imgTrigger);

    // Space also activates the modal.
    await userEvent.keyboard(" ");
    await el.updateComplete;
    expect(el.open).toBe(true);
    await closeAndWait(el);
    expect(document.activeElement).toBe(imgTrigger);

    // Rebinding slot="trigger" to a native button cleans up added attributes on the prior trigger
    // without injecting extra tabindex/role on the native button.
    const nativeBtn = document.createElement("button");
    nativeBtn.slot = "trigger";
    nativeBtn.textContent = "Native trigger";
    imgTrigger.replaceWith(nativeBtn);
    await el.updateComplete;

    expect(imgTrigger.hasAttribute("tabindex")).toBe(false);
    expect(imgTrigger.hasAttribute("role")).toBe(false);
    expect(imgTrigger.hasAttribute("aria-label")).toBe(false);
    expect(imgTrigger.hasAttribute("aria-haspopup")).toBe(false);
    expect(nativeBtn.hasAttribute("tabindex")).toBe(false);
    expect(nativeBtn.hasAttribute("role")).toBe(false);
    expect(nativeBtn.getAttribute("aria-haspopup")).toBe("dialog");
  });

  it("does not add button roles or tabindex to disabled triggers or interactive wrappers", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-modal id="disabled-native" label="Disabled Native">
          <button slot="trigger" id="btn-disabled" disabled>Disabled</button>
          <div><button>Close</button></div>
        </lustrous-modal>
        <lustrous-modal id="disabled-lustrous" label="Disabled Lustrous">
          <lustrous-button slot="trigger" id="lbtn-disabled" disabled>Disabled</lustrous-button>
          <div><button>Close</button></div>
        </lustrous-modal>
        <lustrous-modal id="wrapper-modal" label="Wrapper Modal">
          <div slot="trigger" id="wrapper-trigger">
            <button id="inner-btn">Open via wrapper</button>
          </div>
          <div><button id="wrapper-inside">Inside</button></div>
        </lustrous-modal>
      </div>
    `);
    const mDisabledNative = wrap.querySelector<LustrousModal>("#disabled-native")!;
    const mDisabledLustrous = wrap.querySelector<LustrousModal>("#disabled-lustrous")!;
    const mWrapper = wrap.querySelector<LustrousModal>("#wrapper-modal")!;
    await Promise.all([mDisabledNative.updateComplete, mDisabledLustrous.updateComplete, mWrapper.updateComplete]);

    const btnDisabled = wrap.querySelector<HTMLButtonElement>("#btn-disabled")!;
    expect(btnDisabled.hasAttribute("tabindex")).toBe(false);
    expect(btnDisabled.hasAttribute("role")).toBe(false);
    expect(btnDisabled.getAttribute("aria-haspopup")).toBe("dialog");

    const lbtnDisabled = wrap.querySelector<HTMLElement>("#lbtn-disabled")!;
    expect(lbtnDisabled.hasAttribute("tabindex")).toBe(false);
    expect(lbtnDisabled.hasAttribute("role")).toBe(false);
    expect(lbtnDisabled.getAttribute("aria-haspopup")).toBe("dialog");

    const wrapperTrigger = wrap.querySelector<HTMLElement>("#wrapper-trigger")!;
    const innerBtn = wrap.querySelector<HTMLButtonElement>("#inner-btn")!;
    expect(wrapperTrigger.hasAttribute("tabindex")).toBe(false);
    expect(wrapperTrigger.hasAttribute("role")).toBe(false);
    expect(wrapperTrigger.hasAttribute("aria-haspopup")).toBe(false);
    expect(innerBtn.getAttribute("aria-haspopup")).toBe("dialog");

    // Clicking the inner button opens the modal and Escape restores focus to the inner button.
    innerBtn.focus();
    await userEvent.click(innerBtn);
    await mWrapper.updateComplete;
    expect(mWrapper.open).toBe(true);
    expect(document.activeElement).toBe(wrap.querySelector("#wrapper-inside"));

    const closed = waitComplete(mWrapper, false);
    await userEvent.keyboard("{Escape}");
    await mWrapper.updateComplete;
    await closed;
    expect(document.activeElement).toBe(innerBtn);
  });

  it("forwards aria-description to the inner dialog element", async () => {
    const el = await fixture<LustrousModal>(
      `<lustrous-modal label="Confirm" aria-description="Permanent action"></lustrous-modal>`,
    );
    await el.updateComplete;
    expect(dlg(el).getAttribute("aria-description")).toBe("Permanent action");
  });
});
