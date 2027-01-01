import { afterEach, describe, expect, it, vi } from "vitest";
import { css, fixture, setViewport } from "../../test/fixture.js";
import { DEFAULT_LUSTROUS_LABELS, setLustrousLabels } from "../../theme/labels.js";
import "./lustrous-snackbar.js";
import { dismissSnack, showSnack, type LustrousSnackbar } from "./lustrous-snackbar.js";

const snacks = (el: LustrousSnackbar) => [...el.shadowRoot!.querySelectorAll<HTMLElement>("[part=snack]")];
const live = (el: LustrousSnackbar, role: string) => el.shadowRoot!.querySelector(`.sr-only[role=${role}]`)!;
const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));

afterEach(() => {
  document.querySelectorAll("lustrous-snackbar").forEach((s) => s.remove());
  setLustrousLabels(DEFAULT_LUSTROUS_LABELS);
});

describe("lustrous-snackbar", () => {
  it("keeps the closed viewport hidden and opens in the top layer with polite live announcement", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    const viewport = el.shadowRoot!.querySelector<HTMLElement>("[part=viewport]")!;
    expect(css(viewport, "display")).toBe("none");

    el.show("Project archived", { duration: 0 });
    await el.updateComplete;
    await frame();
    await el.updateComplete;

    const [s] = snacks(el);
    expect(s.textContent).toContain("Project archived");
    expect(viewport.matches(":popover-open")).toBe(true);
    expect(css(s, "border-top-left-radius")).toBe("14px");
    expect(s.querySelector("lustrous-icon-button")).toBeTruthy();
    expect(live(el, "status").textContent).toBe("Project archived");
  });

  it("supports positive, warning, and error variants and announces errors assertively", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar max="4"></lustrous-snackbar>`);
    el.show("Saved", { variant: "positive", duration: 0 });
    el.show("Quota high", { variant: "warning", duration: 0 });
    el.show("Save failed", { variant: "error", duration: 0 });
    await frame();
    await el.updateComplete;

    expect(snacks(el).map((s) => s.dataset.variant)).toEqual(["positive", "warning", "error"]);
    expect(live(el, "alert").textContent).toBe("Save failed");
    expect(live(el, "alert").getAttribute("aria-live")).toBe("assertive");
  });

  it("auto-dismisses after duration and pauses while hovered", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    const onDismiss = vi.fn();
    el.addEventListener("lustrous-snack-dismiss", (e) => onDismiss(e.detail.reason));
    el.show("Saved", { duration: 150 });
    await el.updateComplete;
    snacks(el)[0].dispatchEvent(new PointerEvent("pointerenter"));
    await new Promise((r) => setTimeout(r, 250));
    expect(snacks(el)).toHaveLength(1);
    snacks(el)[0].dispatchEvent(new PointerEvent("pointerleave"));
    await new Promise((r) => setTimeout(r, 250));
    await el.updateComplete;
    expect(snacks(el)).toHaveLength(0);
    expect(onDismiss).toHaveBeenCalledWith("timeout");
  });

  it("runs action callback and dismisses, and respects localized getLustrousLabels()", async () => {
    setLustrousLabels({ notifications: "Meldungen", close: "Schließen" });
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    const undo = vi.fn();
    el.show("Archived", { action: { label: "Undo", onClick: undo }, duration: 0 });
    await el.updateComplete;

    const viewport = el.shadowRoot!.querySelector<HTMLElement>("[part=viewport]")!;
    expect(viewport.getAttribute("aria-label")).toBe("Meldungen");
    const [s] = snacks(el);
    expect(s.querySelector("lustrous-icon-button")!.getAttribute("aria-label")).toBe("Schließen");

    s.querySelector("lustrous-button")!.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    expect(undo).toHaveBeenCalledOnce();
    expect(snacks(el)).toHaveLength(0);
  });

  it("creates a snackbar via showSnack() and clears via dismissSnack()", async () => {
    showSnack("Hello", { duration: 0 });
    const el = document.querySelector("lustrous-snackbar")!;
    await el.updateComplete;
    expect(snacks(el)).toHaveLength(1);
    dismissSnack();
    await el.updateComplete;
    expect(snacks(el)).toHaveLength(0);
  });

  it("defaults to max=3, supports max=1 single-toast replacement, and omits aria-modal", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    expect(el.max).toBe(3);
    el.max = 1;
    el.show("First", { duration: 0 });
    el.show("Second", { duration: 0 });
    await frame();
    await el.updateComplete;
    expect(snacks(el)).toHaveLength(1);
    expect(snacks(el)[0]!.textContent).toContain("Second");
    expect(el.shadowRoot!.querySelector("[aria-modal]")).toBeNull();
  });

  it("stamps viewport data attributes, respects --lustrous-snackbar-bottom-offset, and handles thumbnail load/error/reset", async () => {
    const thumbOk = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#1d4ed8"/></svg>')}`;
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    expect(el.position).toBe("bottom-start");
    const viewport = el.shadowRoot!.querySelector<HTMLElement>("[part=viewport]")!;
    expect(viewport.hasAttribute("data-lustrous-snackbar-viewport")).toBe(true);
    expect(viewport.getAttribute("data-position")).toBe("bottom-start");

    el.style.setProperty("--lustrous-snackbar-bottom-offset", "48px");
    el.show("Saved image", { id: "img", duration: 0, thumbnail: { src: `  ${thumbOk}  ` } });
    await el.updateComplete;
    await frame();
    expect(css(viewport, "bottom")).toBe("48px");

    const snack = snacks(el)[0]!;
    expect(snack.classList.contains("has-thumbnail")).toBe(true);
    expect(css(snack, "padding-inline-start")).toBe("12px");
    const img = snack.querySelector<HTMLImageElement>('img[part="thumbnail"].thumbnail')!;
    expect(img).toBeTruthy();
    expect(img.alt).toBe("");
    expect(img.getAttribute("aria-hidden")).toBe("true");
    expect(img.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(img.width).toBe(40);
    expect(img.height).toBe(40);

    // Failed thumbnail hides cleanly and restores default start padding.
    el.show("Broken image", { id: "img", duration: 0, thumbnail: { src: "data:image/png;base64,broken" } });
    await el.updateComplete;
    await expect.poll(() => snacks(el)[0]!.querySelector("img.thumbnail")).toBeNull();
    expect(snacks(el)[0]!.classList.contains("has-thumbnail")).toBe(false);
    expect(css(snacks(el)[0]!, "padding-inline-start")).toBe("24px");

    // Updating the same id with a valid src resets the error state and renders the thumbnail again.
    el.show("Recovered image", { id: "img", duration: 0, thumbnail: { src: thumbOk } });
    await el.updateComplete;
    expect(snacks(el)[0]!.querySelector("img.thumbnail")).toBeTruthy();
    expect(snacks(el)[0]!.classList.contains("has-thumbnail")).toBe(true);
  });

  it("clears the prior auto-dismiss timer when replacing a snack with the same id", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    el.show("First", { id: "same", duration: 60 });
    await el.updateComplete;
    el.show("Second", { id: "same", duration: 400 });
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 120));
    expect(snacks(el).map((n) => n.querySelector(".message")?.textContent)).toEqual(["Second"]);
    el.dismiss();
  });

  it("respects --lustrous-snackbar-top-offset and stretches viewport + snack full-width on mobile", async () => {
    try {
      await setViewport(1200, 800);
      const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar position="top-start"></lustrous-snackbar>`);
      const viewport = el.shadowRoot!.querySelector<HTMLElement>("[part=viewport]")!;
      expect(viewport.getAttribute("data-position")).toBe("top-start");

      el.show("Top notice", { duration: 0 });
      await el.updateComplete;
      await frame();

      expect(css(viewport, "top")).toBe("0px");
      el.style.setProperty("--lustrous-snackbar-top-offset", "64px");
      expect(css(viewport, "top")).toBe("64px");

      const snack = snacks(el)[0]!;
      snack.getAnimations().forEach((a) => a.finish());

      // Desktop (> 768px): viewport and snack stay auto/content-sized.
      await expect.poll(() => viewport.getBoundingClientRect().width).toBeLessThan(600);
      await expect.poll(() => Math.round(snack.getBoundingClientRect().width)).toBeGreaterThanOrEqual(344);
      expect(snack.getBoundingClientRect().width).toBeLessThan(520);

      // Mobile (<= 768px): viewport spans 100% (420px) and snack spans available width (420 - 32 = 388px).
      await setViewport(420, 800);
      await expect.poll(() => Math.round(viewport.getBoundingClientRect().width)).toBe(420);
      await expect.poll(() => Math.round(snack.getBoundingClientRect().width)).toBe(388);
    } finally {
      await setViewport(1200, 800);
    }
  });

  it("keeps action snackbars persistent and dismissible by default while respecting explicit duration", async () => {
    vi.useFakeTimers();
    try {
      const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
      el.show("Changes saved", { action: { label: "Undo" } });
      await el.updateComplete;

      expect(snacks(el)).toHaveLength(1);
      expect(snacks(el)[0]!.querySelector("lustrous-icon-button")).toBeTruthy();

      await vi.advanceTimersByTimeAsync(10_000);
      await el.updateComplete;
      expect(snacks(el)).toHaveLength(1);

      el.show("Timed action", { action: { label: "Retry" }, duration: 2000 });
      await el.updateComplete;
      expect(snacks(el)).toHaveLength(2);
      expect(snacks(el)[1]!.querySelector("lustrous-icon-button")).toBeTruthy();

      await vi.advanceTimersByTimeAsync(2000);
      await el.updateComplete;
      expect(snacks(el)).toHaveLength(1);
      expect(snacks(el)[0]!.querySelector(".message")?.textContent).toBe("Changes saved");

      el.dismiss();
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserves focus inside the viewport during snack updates and defers raise() until focus leaves", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar></lustrous-snackbar>`);
    const outside = document.createElement("button");
    outside.textContent = "Outside";
    document.body.append(outside);
    try {
      const viewport = el.shadowRoot!.querySelector<HTMLElement>("[part=viewport]")!;
      const firstId = el.show("First action", { action: { label: "Undo" } });
      await el.updateComplete;
      await frame();

      const actionHost = snacks(el)[0]!.querySelector<HTMLElement>("lustrous-button")!;
      const actionBtn = actionHost.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
      actionBtn.focus();
      expect(el.shadowRoot!.activeElement).toBe(actionHost);
      expect(actionHost.shadowRoot!.activeElement).toBe(actionBtn);

      const hideSpy = vi.spyOn(viewport, "hidePopover");
      const showSpy = vi.spyOn(viewport, "showPopover");

      // Adding another snack while focused must not drop focus or toggle the popover.
      const secondId = el.show("Second notice", { duration: 0 });
      await el.updateComplete;
      expect(hideSpy).not.toHaveBeenCalled();
      expect(showSpy).not.toHaveBeenCalled();
      expect(el.shadowRoot!.activeElement).toBe(actionHost);
      expect(actionHost.shadowRoot!.activeElement).toBe(actionBtn);

      // Removing a different snack while focused must also preserve focus.
      el.dismiss(secondId);
      await el.updateComplete;
      expect(hideSpy).not.toHaveBeenCalled();
      expect(showSpy).not.toHaveBeenCalled();
      expect(el.shadowRoot!.activeElement).toBe(actionHost);
      expect(actionHost.shadowRoot!.activeElement).toBe(actionBtn);

      // Moving focus to another control inside the viewport keeps raise() deferred.
      const closeHost = snacks(el)[0]!.querySelector<HTMLElement>("lustrous-icon-button")!;
      const closeBtn = closeHost.shadowRoot!.querySelector<HTMLButtonElement>("button")!;
      closeBtn.focus();
      await frame();
      expect(hideSpy).not.toHaveBeenCalled();
      expect(showSpy).not.toHaveBeenCalled();
      expect(el.shadowRoot!.activeElement).toBe(closeHost);

      // Once focus leaves the viewport, the deferred raise() runs.
      outside.focus();
      await frame();
      expect(hideSpy).toHaveBeenCalledTimes(1);
      expect(showSpy).toHaveBeenCalledTimes(1);
      expect(viewport.matches(":popover-open")).toBe(true);

      el.dismiss(firstId);
      await el.updateComplete;
      expect(viewport.matches(":popover-open")).toBe(false);
    } finally {
      outside.remove();
    }
  });

  it("applies viewport edge offset via CSSOM custom property without inline style leakage", async () => {
    const el = await fixture<LustrousSnackbar>(`<lustrous-snackbar offset="64"></lustrous-snackbar>`);
    await el.updateComplete;
    expect(el.style.getPropertyValue("--_lustrous-snackbar-offset")).toBe("64px");

    el.offset = "4rem";
    await el.updateComplete;
    expect(el.style.getPropertyValue("--_lustrous-snackbar-offset")).toBe("4rem");

    el.offset = undefined;
    await el.updateComplete;
    expect(el.style.getPropertyValue("--_lustrous-snackbar-offset")).toBe("");
  });
});
