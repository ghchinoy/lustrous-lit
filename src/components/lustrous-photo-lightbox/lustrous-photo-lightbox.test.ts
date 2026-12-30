import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { css, fixture } from "../../test/fixture.js";
import "./lustrous-photo-lightbox.js";
import { captureLightboxOriginRect, type LustrousPhotoLightbox } from "./lustrous-photo-lightbox.js";

const SVG = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#1d4ed8"/></svg>')}`;
const dlg = (el: LustrousPhotoLightbox) => el.shadowRoot!.querySelector("dialog")!;
const stage = (el: LustrousPhotoLightbox) => el.shadowRoot!.querySelector<HTMLElement>("[part=stage]")!;

async function make(attrs: string) {
  const wrap = await fixture<HTMLElement>(
    `<div><button id="opener">Open</button><lustrous-photo-lightbox ${attrs}><button slot="actions" id="share">Share</button></lustrous-photo-lightbox></div>`,
  );
  const el = wrap.querySelector<LustrousPhotoLightbox>("lustrous-photo-lightbox")!;
  await el.updateComplete;
  return { el, wrap };
}

describe("lustrous-photo-lightbox", () => {
  it("opens as a dark immersive modal named by heading and shows image + ambient backdrop after load", async () => {
    const { el, wrap } = await make(`heading="Team summit"`);
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);
    const loaded = new Promise((r) => el.addEventListener("load", r, { once: true }));
    wrap.querySelector<HTMLButtonElement>("#opener")!.focus();
    el.src = SVG;
    el.open = true;
    await el.updateComplete;
    expect(dlg(el).matches(":modal")).toBe(true);
    expect(dlg(el).getAttribute("aria-modal")).toBe("true");
    expect(dlg(el).getAttribute("aria-label")).toBe("Team summit");

    await loaded;
    await el.updateComplete;
    const img = stage(el).querySelector("img")!;
    expect(img.alt).toBe("Team summit");
    expect(css(img, "display")).toBe("block");
    expect(css(img, "object-fit")).toBe("contain");
    expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();
    expect(stage(el).querySelector(".loading")).toBeNull();
    expect(css(dlg(el), "color-scheme")).toBe("dark");
    expect(el.querySelector("#share")!.assignedSlot!.name).toBe("actions");
    el.open = false;
    await el.updateComplete;
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("shows missing-media placeholder when src is empty or fails to load", async () => {
    const { el } = await make(`open`);
    expect(dlg(el).getAttribute("aria-label")).toBe("Image preview");
    expect(stage(el).querySelector(".missing")).toBeTruthy();

    const failed = new Promise((r) => el.addEventListener("error", r, { once: true }));
    el.src = "data:image/png;base64,broken";
    await failed;
    await el.updateComplete;
    expect(stage(el).querySelector(".missing")).toBeTruthy();
    expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();
    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("closes via back button (size='s'), Escape, and scrim click, restoring focus to opener", async () => {
    const { el, wrap } = await make(`src="${SVG}"`);
    const opener = wrap.querySelector<HTMLButtonElement>("#opener")!;
    const reasons: string[] = [];
    el.addEventListener("lustrous-close-request", (e) => reasons.push(e.detail.reason));

    opener.focus();
    el.open = true;
    await el.updateComplete;
    const back = el.shadowRoot!.querySelector<HTMLElement & { size: string }>("lustrous-icon-button.back")!;
    expect(back.getAttribute("aria-label")).toBe("Close");
    expect(back.size).toBe("s");
    back.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(el.open).toBe(false);
    await expect.poll(() => document.activeElement).toBe(opener);

    el.open = true;
    await el.updateComplete;
    await userEvent.keyboard("{Escape}");
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);

    el.open = true;
    await el.updateComplete;
    await userEvent.click(document.body, { position: { x: 5, y: 300 } });
    await el.updateComplete;

    expect(reasons).toEqual(["dismiss", "escape", "scrim"]);
    expect(el.open).toBe(false);
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("keeps lightbox open when clicking slotted actions", async () => {
    const { el, wrap } = await make(`src="${SVG}" open`);
    const onClick = vi.fn();
    wrap.querySelector("#share")!.addEventListener("click", onClick);
    await userEvent.click(wrap.querySelector("#share")!);
    expect(onClick).toHaveBeenCalledOnce();
    expect(el.open).toBe(true);
    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("supports rounded stage, disabled end navigation controls, and RTL-aware ArrowLeft/ArrowRight shortcuts", async () => {
    const wrap = await fixture<HTMLElement>(
      `<div dir="rtl"><lustrous-photo-lightbox open rounded src="${SVG}" heading="Place photo"></lustrous-photo-lightbox></div>`,
    );
    const el = wrap.querySelector<LustrousPhotoLightbox>("lustrous-photo-lightbox")!;
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    el.navigation = { previousLabel: "Previous photo", nextLabel: "Next photo", onPrevious, onNext };
    await el.updateComplete;

    expect(css(stage(el), "border-top-left-radius")).toBe("14px");
    const prevBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=previous-button]")!;
    const nextBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=next-button]")!;
    expect(prevBtn.getAttribute("aria-label")).toBe("Previous photo");
    expect(nextBtn.getAttribute("aria-label")).toBe("Next photo");

    // In RTL, ArrowRight goes to previous and ArrowLeft goes to next.
    await userEvent.keyboard("{ArrowRight}");
    expect(onPrevious).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{ArrowLeft}");
    expect(onNext).toHaveBeenCalledTimes(1);

    // Omitting onPrevious disables the previous button.
    el.navigation = { previousLabel: "Previous photo", nextLabel: "Next photo", onNext };
    await el.updateComplete;
    expect(prevBtn.disabled).toBe(true);
    expect(nextBtn.disabled).toBe(false);

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("gates explicit ambient-src behind loaded && !failed and clears failed state on reopen", async () => {
    const { el } = await make(`open ambient-src="${SVG}"`);
    const failed = new Promise((r) => el.addEventListener("error", r, { once: true }));
    el.src = "data:image/png;base64,broken";
    expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();
    await failed;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();
    expect(stage(el).querySelector(".missing")).toBeTruthy();

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);

    el.open = true;
    await el.updateComplete;
    expect(stage(el).querySelector("img")).toBeTruthy();
    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("plays originRect WAAPI FLIP motion, marks popup inert while exiting, and emits lustrous-open-change-complete", async () => {
    expect(typeof captureLightboxOriginRect).toBe("function");
    const { el, wrap } = await make(`src="${SVG}" heading="Gallery photo"`);
    const opener = wrap.querySelector<HTMLButtonElement>("#opener")!;
    const captured = captureLightboxOriginRect(opener);
    expect(captured).not.toBeNull();
    expect(captured!.width).toBeGreaterThan(0);

    const originA = { left: 10, top: 20, width: 80, height: 60 };
    const originB = { left: 120, top: 20, width: 80, height: 60 };
    const loaded = new Promise((r) => el.addEventListener("load", r, { once: true }));
    el.originRect = originA;
    el.open = true;
    await el.updateComplete;
    await loaded;
    await el.updateComplete;

    const st = stage(el);
    const animateSpy = vi.spyOn(st, "animate");
    el.originRect = originB;
    await el.updateComplete;
    expect(animateSpy).not.toHaveBeenCalled();

    const completed = new Promise<void>((resolve) => {
      el.addEventListener("lustrous-open-change-complete", (e) => {
        if (!e.detail.open) resolve();
      });
    });
    el.open = false;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector<HTMLElement>(".popup")!.inert).toBe(true);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(animateSpy).toHaveBeenCalledTimes(1);
    }
    await completed;
    expect(dlg(el).open).toBe(false);
    animateSpy.mockRestore();
  });

  it("forwards reflected cross-origin to stage img and resolves ambient-cross-origin on ambient backdrop", async () => {
    // 1. Omitted cross-origin leaves crossorigin absent on both stage and ambient images.
    const plain = await make(`heading="Plain"`);
    const plainLoaded = new Promise((r) => plain.el.addEventListener("load", r, { once: true }));
    plain.el.src = SVG;
    plain.el.open = true;
    await plainLoaded;
    await plain.el.updateComplete;
    expect(stage(plain.el).querySelector("img")!.hasAttribute("crossorigin")).toBe(false);
    expect(plain.el.shadowRoot!.querySelector(".ambient")!.hasAttribute("crossorigin")).toBe(false);
    plain.el.open = false;
    await plain.el.updateComplete;
    await expect.poll(() => dlg(plain.el).open).toBe(false);

    // 2. cross-origin="anonymous" without ambient-src forwards to both stage and ambient images.
    const inherited = await make(`heading="Inherited" cross-origin="anonymous"`);
    expect(inherited.el.crossOrigin).toBe("anonymous");
    expect(inherited.el.getAttribute("cross-origin")).toBe("anonymous");
    const inhLoaded = new Promise((r) => inherited.el.addEventListener("load", r, { once: true }));
    inherited.el.src = SVG;
    inherited.el.open = true;
    await inhLoaded;
    await inherited.el.updateComplete;
    expect(stage(inherited.el).querySelector("img")!.getAttribute("crossorigin")).toBe("anonymous");
    expect(inherited.el.shadowRoot!.querySelector(".ambient")!.getAttribute("crossorigin")).toBe("anonymous");

    // 3. Explicit ambient-cross-origin overrides inherited cross-origin (including empty string "").
    inherited.el.ambientCrossOrigin = "use-credentials";
    await inherited.el.updateComplete;
    expect(inherited.el.getAttribute("ambient-cross-origin")).toBe("use-credentials");
    expect(stage(inherited.el).querySelector("img")!.getAttribute("crossorigin")).toBe("anonymous");
    expect(inherited.el.shadowRoot!.querySelector(".ambient")!.getAttribute("crossorigin")).toBe("use-credentials");

    inherited.el.crossOrigin = "";
    inherited.el.ambientCrossOrigin = undefined;
    await inherited.el.updateComplete;
    expect(stage(inherited.el).querySelector("img")!.getAttribute("crossorigin")).toBe("");
    expect(inherited.el.shadowRoot!.querySelector(".ambient")!.getAttribute("crossorigin")).toBe("");
    inherited.el.open = false;
    await inherited.el.updateComplete;
    await expect.poll(() => dlg(inherited.el).open).toBe(false);

    // 4. Explicit ambient-src without ambient-cross-origin does NOT inherit cross-origin from stage.
    const separate = await make(`heading="Separate" cross-origin="use-credentials" ambient-src="${SVG}"`);
    const sepLoaded = new Promise((r) => separate.el.addEventListener("load", r, { once: true }));
    separate.el.src = SVG;
    separate.el.open = true;
    await sepLoaded;
    await separate.el.updateComplete;
    expect(stage(separate.el).querySelector("img")!.getAttribute("crossorigin")).toBe("use-credentials");
    expect(separate.el.shadowRoot!.querySelector(".ambient")!.hasAttribute("crossorigin")).toBe(false);

    separate.el.ambientCrossOrigin = "anonymous";
    await separate.el.updateComplete;
    expect(separate.el.shadowRoot!.querySelector(".ambient")!.getAttribute("crossorigin")).toBe("anonymous");
    separate.el.open = false;
    await separate.el.updateComplete;
    await expect.poll(() => dlg(separate.el).open).toBe(false);
  });

  it("mounts 0 media or ambient elements and triggers 0 network requests across 20 closed lightboxes", async () => {
    const runId = `photo-closed-${Date.now()}`;
    const markup = Array.from(
      { length: 20 },
      (_, i) =>
        `<lustrous-photo-lightbox heading="Photo ${i}" src="/media/${runId}-${i}.png" ambient-src="/media/${runId}-ambient-${i}.png"><button slot="trigger">Open ${i}</button></lustrous-photo-lightbox>`,
    ).join("");
    const wrap = await fixture<HTMLElement>(`<div>${markup}</div>`);
    const items = [...wrap.querySelectorAll<LustrousPhotoLightbox>("lustrous-photo-lightbox")];
    await Promise.all(items.map((el) => el.updateComplete));

    for (const el of items) {
      expect(stage(el)).toBeNull();
      expect(el.shadowRoot!.querySelector(".popup")).toBeNull();
      expect(el.shadowRoot!.querySelector("lustrous-icon-button")).toBeNull();
      expect(el.shadowRoot!.querySelector(".ambient-layer")).toBeNull();
      expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();
    }

    // Mutating src and ambient-src while closed must not mount media or fire requests.
    items[0].src = `/media/${runId}-updated.png`;
    items[0].ambientSrcProp = `/media/${runId}-ambient-updated.png`;
    await items[0].updateComplete;
    expect(stage(items[0])).toBeNull();
    expect(items[0].shadowRoot!.querySelector(".ambient")).toBeNull();

    // Give the browser a tick to ensure no deferred resource requests were queued.
    await new Promise((r) => setTimeout(r, 50));
    const entries = performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.includes(`/media/${runId}-`));
    expect(entries).toHaveLength(0);
  });

  it("keeps media mounted during exit transition, unmounts after close completes, and reloads cleanly on reopen", async () => {
    const { el } = await make(`src="${SVG}" heading="Reopen test"`);
    expect(stage(el)).toBeNull();
    expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();

    const firstLoad = new Promise((r) => el.addEventListener("load", r, { once: true }));
    el.open = true;
    await firstLoad;
    await el.updateComplete;
    expect(stage(el).querySelector("img")).toBeTruthy();
    expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();

    const closeDone = new Promise<void>((resolve) => {
      el.addEventListener(
        "lustrous-open-change-complete",
        (e) => {
          if (!e.detail.open) resolve();
        },
        { once: true },
      );
    });
    el.open = false;
    await el.updateComplete;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(dlg(el).open).toBe(true);
      expect(stage(el).querySelector("img")).toBeTruthy();
      expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();
    }

    await closeDone;
    await el.updateComplete;
    expect(dlg(el).open).toBe(false);
    expect(stage(el)).toBeNull();
    expect(el.shadowRoot!.querySelector(".popup")).toBeNull();
    expect(el.shadowRoot!.querySelector(".ambient-layer")).toBeNull();

    // Reopening must re-run the load and ambient lifecycle cleanly.
    const secondLoad = new Promise((r) => el.addEventListener("load", r, { once: true }));
    el.open = true;
    await secondLoad;
    await el.updateComplete;
    const reopenedImg = stage(el).querySelector("img")!;
    expect(reopenedImg).toBeTruthy();
    expect(css(reopenedImg, "display")).toBe("block");
    expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();
    expect(stage(el).querySelector(".loading")).toBeNull();

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("preserves custom default-slot media detection while gating ambient rendering when closed", async () => {
    const wrap = await fixture<HTMLElement>(
      `<div><lustrous-photo-lightbox heading="Custom" ambient-src="${SVG}"><canvas id="custom-canvas" width="100" height="80"></canvas></lustrous-photo-lightbox></div>`,
    );
    const el = wrap.querySelector<LustrousPhotoLightbox>("lustrous-photo-lightbox")!;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();
    expect(stage(el)).toBeNull();

    el.open = true;
    await el.updateComplete;
    const slot = stage(el).querySelector("slot");
    expect(slot).toBeTruthy();
    expect(slot!.assignedElements()).toContain(wrap.querySelector("#custom-canvas"));
    expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("renders close button first in DOM/Tab order and moves focus on disabled navigation boundaries", async () => {
    const { el, wrap } = await make(`src="${SVG}" heading="Gallery item"`);
    const items = ["Photo 1", "Photo 2"];
    let index = 1;
    const syncNav = () => {
      el.navigation = {
        previousLabel: "Previous photo",
        nextLabel: "Next photo",
        onPrevious:
          index > 0
            ? () => {
                index -= 1;
                syncNav();
              }
            : undefined,
        onNext:
          index < items.length - 1
            ? () => {
                index += 1;
                syncNav();
              }
            : undefined,
      };
    };
    syncNav();
    el.open = true;
    await el.updateComplete;

    const popup = el.shadowRoot!.querySelector<HTMLElement>(".popup")!;
    const back = el.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.back")!;
    const prevBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=previous-button]")!;
    const nextBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=next-button]")!;

    // Close button renders first inside .popup before .viewport and .nav controls.
    expect(popup.firstElementChild).toBe(back);

    // Tab from the opened dialog visits the close button first, then slotted actions, then enabled nav button.
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(back);
    await userEvent.tab();
    expect(document.activeElement).toBe(wrap.querySelector("#share"));
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(prevBtn);

    // Clicking Previous at index 1 -> 0 disables Previous and enables Next (2-item gallery); focus moves to Next.
    prevBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    await expect.poll(() => el.shadowRoot!.activeElement).toBe(nextBtn);
    expect(prevBtn.disabled).toBe(true);
    expect(nextBtn.disabled).toBe(false);

    // Clicking Next at index 0 -> 1 disables Next and enables Previous; focus moves to Previous.
    nextBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    await expect.poll(() => el.shadowRoot!.activeElement).toBe(prevBtn);
    expect(nextBtn.disabled).toBe(true);
    expect(prevBtn.disabled).toBe(false);

    // Disabling both navigation buttons while Previous is focused moves focus to the close button.
    el.navigation = { previousLabel: "Previous photo", nextLabel: "Next photo" };
    await el.updateComplete;
    await expect.poll(() => el.shadowRoot!.activeElement).toBe(back);
    expect(document.activeElement).not.toBe(document.body);

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("scopes full dark-mode and platter tokens to slotted actions controls even on a light-mode page", async () => {
    await Promise.all([
      import("../lustrous-badge/lustrous-badge.js"),
      import("../lustrous-box/lustrous-box.js"),
      import("../lustrous-kbd/lustrous-kbd.js"),
      import("../lustrous-segmented-control/lustrous-segmented-control.js"),
    ]);
    const { darkColors } = await import("../../theme/tokens.js");
    const prevTheme = document.documentElement.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", "light");
    try {
      const el = await fixture<LustrousPhotoLightbox>(`
        <lustrous-photo-lightbox open src="${SVG}" heading="Light page contrast test">
          <div slot="actions" id="slot-actions">
            <lustrous-kbd id="slot-kbd" keys="Esc"></lustrous-kbd>
            <lustrous-badge id="slot-badge" tone="cobalt">RAW</lustrous-badge>
            <lustrous-box id="slot-box" background="surface-container">Caption</lustrous-box>
            <lustrous-segmented-control id="slot-seg" value="fit"></lustrous-segmented-control>
          </div>
        </lustrous-photo-lightbox>
      `);
      const seg = el.querySelector<HTMLElement & { options: Array<{ value: string; label: string }>; updateComplete: Promise<boolean> }>("#slot-seg")!;
      seg.options = [
        { value: "fit", label: "Fit" },
        { value: "actual", label: "100%" },
      ];
      await Promise.all([el.updateComplete, seg.updateComplete]);

      const actions = el.querySelector<HTMLElement>("#slot-actions")!;
      const cs = getComputedStyle(actions);
      expect(cs.getPropertyValue("--lustrous-color-surface-container").trim().toLowerCase()).toBe(
        darkColors["surface-container"]!.toLowerCase(),
      );
      expect(cs.getPropertyValue("--lustrous-color-surface-container-low").trim().toLowerCase()).toBe(
        darkColors["surface-container-low"]!.toLowerCase(),
      );
      expect(cs.getPropertyValue("--lustrous-color-outline-variant").trim().toLowerCase()).toBe(
        darkColors["outline-variant"]!.toLowerCase(),
      );
      expect(cs.getPropertyValue("--lustrous-color-category-cobalt").trim().toLowerCase()).toBe(
        darkColors["category-cobalt"]!.toLowerCase(),
      );
      expect(cs.getPropertyValue("--lustrous-platter-background").trim()).toContain("17, 24, 39");
      expect(cs.colorScheme).toBe("dark");

      el.open = false;
      await el.updateComplete;
      await expect.poll(() => dlg(el).open).toBe(false);
    } finally {
      if (prevTheme === null) document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", prevTheme);
    }
  });
});
