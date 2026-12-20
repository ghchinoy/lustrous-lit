import type { ReactiveController, ReactiveControllerHost } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AriaDescriptionBinder } from "./a11y.js";
import { HOVER_BRIDGE_MS, HoverIntentController } from "./hover-intent.js";

function createMockHost(): ReactiveControllerHost & { disconnect(): void } {
  const controllers = new Set<ReactiveController>();
  return {
    addController(c) {
      controllers.add(c);
    },
    removeController(c) {
      controllers.delete(c);
    },
    requestUpdate() {},
    updateComplete: Promise.resolve(true),
    disconnect() {
      for (const c of controllers) c.hostDisconnected?.();
    },
  };
}

describe("HoverIntentController", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("bridges pointer travel from trigger to surface across the 150ms hover bridge", () => {
    vi.useFakeTimers();
    const host = createMockHost();
    let open = false;
    const onOpen = vi.fn(() => {
      open = true;
    });
    const onClose = vi.fn(() => {
      open = false;
    });

    const ctrl = new HoverIntentController(host, {
      openDelay: () => 50,
      closeDelay: () => 0,
      canOpen: () => !open,
      canClose: () => open,
      onOpen,
      onClose,
    });

    ctrl.onTriggerEnter();
    expect(open).toBe(false);
    vi.advanceTimersByTime(50);
    expect(open).toBe(true);
    expect(onOpen).toHaveBeenCalledTimes(1);

    // Leave trigger and enter surface before 150ms bridge expires.
    ctrl.onTriggerLeave();
    vi.advanceTimersByTime(HOVER_BRIDGE_MS - 10);
    expect(open).toBe(true);
    ctrl.onSurfaceEnter();
    vi.advanceTimersByTime(300);
    expect(open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    // Leave surface -> closes after bridge expires.
    ctrl.onSurfaceLeave();
    vi.advanceTimersByTime(HOVER_BRIDGE_MS - 1);
    expect(open).toBe(true);
    vi.advanceTimersByTime(1);
    expect(open).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps overlay open on pointer leave when focus is inside and cleans up on disconnect", () => {
    vi.useFakeTimers();
    const host = createMockHost();
    let open = true;
    let focusInside = true;
    const onClose = vi.fn(() => {
      open = false;
    });

    const ctrl = new HoverIntentController(host, {
      openDelay: () => 0,
      canOpen: () => !open,
      canClose: () => open,
      isFocusInside: () => focusInside,
      onOpen: () => {
        open = true;
      },
      onClose,
    });

    ctrl.onTriggerEnter();
    ctrl.onTriggerLeave();
    vi.advanceTimersByTime(500);
    expect(open).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    // Focus enters during pending close timer -> cancels close.
    focusInside = false;
    ctrl.onTriggerEnter();
    ctrl.onTriggerLeave();
    vi.advanceTimersByTime(50);
    focusInside = true;
    ctrl.notifyFocusIn();
    vi.advanceTimersByTime(500);
    expect(open).toBe(true);

    // Disconnect cancels any pending timer.
    focusInside = false;
    ctrl.onSurfaceEnter();
    ctrl.onSurfaceLeave();
    host.disconnect();
    vi.advanceTimersByTime(500);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("AriaDescriptionBinder", () => {
  it("uses aria-describedby on same-root native targets and aria-description on custom elements or anchor targets without clobbering caller attributes", () => {
    const binder = new AriaDescriptionBinder();
    const container = document.createElement("div");
    const nativeBtn = document.createElement("button");
    nativeBtn.setAttribute("aria-describedby", "caller-id");
    const bubble = document.createElement("div");
    bubble.id = "tip-1";
    container.append(nativeBtn, bubble);

    binder.sync({
      target: nativeBtn,
      bubble,
      bubbleId: "tip-1",
      text: "Save changes",
      active: true,
      preferDescribedBy: true,
    });
    expect(nativeBtn.getAttribute("aria-describedby")).toBe("caller-id tip-1");
    expect(nativeBtn.hasAttribute("aria-description")).toBe(false);

    // Switching to an anchor target restores nativeBtn and sets aria-description on the anchor.
    const anchorEl = document.createElement("div");
    anchorEl.setAttribute("aria-description", "Existing hint");
    binder.sync({
      target: anchorEl,
      bubble,
      bubbleId: "tip-1",
      text: "Reconnect to export",
      active: true,
      preferDescribedBy: false,
    });
    expect(nativeBtn.getAttribute("aria-describedby")).toBe("caller-id");
    expect(anchorEl.getAttribute("aria-description")).toBe("Existing hint. Reconnect to export");

    // Clearing restores the caller's original aria-description.
    binder.clear();
    expect(anchorEl.getAttribute("aria-description")).toBe("Existing hint");
  });
});
