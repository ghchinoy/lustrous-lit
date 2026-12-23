import { LitElement, html } from "lit";
import { describe, expect, it, vi } from "vitest";
import { DocumentListenersController } from "./document-listeners.js";

class TestListenerHost extends LitElement {
  events: string[] = [];
  deactivatedCount = 0;
  readonly docListeners: DocumentListenersController;

  constructor(initialActive = false) {
    super();
    this.docListeners = new DocumentListenersController(this, {
      active: initialActive,
      listeners: [
        {
          type: "keydown",
          listener: (e) => {
            this.events.push(`capture:${e.key}`);
          },
          options: true,
        },
        {
          type: "keydown",
          listener: (e) => {
            this.events.push(`bubble:${e.key}`);
          },
        },
      ],
      onDeactivate: () => {
        this.deactivatedCount += 1;
      },
    });
  }

  protected override render() {
    return html`<span>host</span>`;
  }
}

if (!customElements.get("test-document-listener-host")) {
  customElements.define("test-document-listener-host", TestListenerHost);
}

describe("DocumentListenersController", () => {
  it("stays inactive while disconnected and attaches only when active and connected", () => {
    const host = new TestListenerHost(false);
    document.body.append(host);
    try {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
      expect(host.events).toEqual([]);
      expect(host.deactivatedCount).toBe(0);

      // Idempotent setActive(false) does not trigger onDeactivate
      host.docListeners.setActive(false);
      expect(host.deactivatedCount).toBe(0);

      // Activate attaches listeners in capture then bubble order
      host.docListeners.setActive(true);
      // Idempotent setActive(true) does not double-attach
      host.docListeners.setActive(true);

      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      expect(host.events).toEqual(["capture:Escape", "bubble:Escape"]);

      // Deactivate detaches listeners and calls onDeactivate once
      host.docListeners.setActive(false);
      host.docListeners.setActive(false);
      expect(host.deactivatedCount).toBe(1);

      host.events = [];
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      expect(host.events).toEqual([]);
    } finally {
      host.remove();
    }
  });

  it("attaches automatically on hostConnected when initially active and detaches on hostDisconnected", () => {
    const host = new TestListenerHost(true);
    // Not connected yet: listeners must not be attached
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true }));
    expect(host.events).toEqual([]);

    // Connect: listeners attach automatically
    document.body.append(host);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "x", bubbles: true }));
    expect(host.events).toEqual(["capture:x", "bubble:x"]);

    // Disconnect: listeners detach automatically and onDeactivate runs
    host.remove();
    expect(host.deactivatedCount).toBe(1);

    host.events = [];
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "y", bubbles: true }));
    expect(host.events).toEqual([]);

    // Reconnect while still active: listeners re-attach automatically
    document.body.append(host);
    try {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "z", bubbles: true }));
      expect(host.events).toEqual(["capture:z", "bubble:z"]);
    } finally {
      host.remove();
    }
    expect(host.deactivatedCount).toBe(2);
  });

  it("respects capture vs bubble listener options on addEventListener and removeEventListener", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");
    const host = new TestListenerHost(false);
    document.body.append(host);
    try {
      expect(addSpy).not.toHaveBeenCalled();

      host.docListeners.setActive(true);
      expect(addSpy).toHaveBeenCalledTimes(2);
      expect(addSpy.mock.calls[0]?.[0]).toBe("keydown");
      expect(addSpy.mock.calls[0]?.[2]).toBe(true);
      expect(addSpy.mock.calls[1]?.[0]).toBe("keydown");
      expect(addSpy.mock.calls[1]?.[2]).toBeUndefined();

      host.docListeners.setActive(false);
      expect(removeSpy).toHaveBeenCalledTimes(2);
      expect(removeSpy.mock.calls[0]?.[0]).toBe("keydown");
      expect(removeSpy.mock.calls[0]?.[1]).toBe(addSpy.mock.calls[0]?.[1]);
      expect(removeSpy.mock.calls[0]?.[2]).toBe(true);
      expect(removeSpy.mock.calls[1]?.[0]).toBe("keydown");
      expect(removeSpy.mock.calls[1]?.[1]).toBe(addSpy.mock.calls[1]?.[1]);
      expect(removeSpy.mock.calls[1]?.[2]).toBeUndefined();
    } finally {
      host.remove();
      addSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });
});
