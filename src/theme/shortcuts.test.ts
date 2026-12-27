import { html, LitElement } from "lit";
import { customElement } from "lit/decorators.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fixture } from "../test/fixture.js";
import {
  formatShortcut,
  getAriaKeyShortcuts,
  getShortcutKeyLabels,
  isMacPlatform,
  LUSTROUS_SHORTCUT_SCOPE_ATTR,
  LustrousShortcutController,
  LustrousShortcutScopeController,
  matchesShortcut,
  registerExternalModal,
  resetKeyboardShortcutsForTesting,
  ROOT_SCOPE_ID,
  ShortcutManager,
  unregisterExternalModal,
} from "./shortcuts.js";

@customElement("test-shortcut-host")
class TestShortcutHost extends LitElement {
  count = 0;
  readonly shortcut = new LustrousShortcutController(this, {
    id: "save",
    keys: "Mod+S",
    onTrigger: () => {
      this.count += 1;
    },
  });
  override render() {
    return html`<slot></slot>`;
  }
}

@customElement("test-scope-overlay")
class TestScopeOverlay extends LitElement {
  readonly scope = new LustrousShortcutScopeController(this, { active: true });
  override render() {
    return html`<slot></slot>`;
  }
}

describe("Lustrous keyboard shortcuts", () => {
  afterEach(() => {
    resetKeyboardShortcutsForTesting();
  });

  it("formats platform key labels and W3C aria-keyshortcuts", () => {
    expect(getShortcutKeyLabels("Mod+Shift+K", true)).toEqual(["⇧", "⌘", "K"]);
    expect(getShortcutKeyLabels("Mod+Shift+K", false)).toEqual(["Ctrl", "Shift", "K"]);
    expect(formatShortcut("Mod+K", true)).toBe("⌘K");
    expect(formatShortcut("Mod+K", false)).toBe("Ctrl+K");
    expect(getAriaKeyShortcuts("Mod+K", false)).toBe("Control+K");
  });

  it("matches chords and pauses root shortcuts while an overlay scope is active", async () => {
    const ev = new KeyboardEvent("keydown", { key: "s", metaKey: true, bubbles: true, cancelable: true });
    expect(matchesShortcut(ev, "Mod+S", true)).toBe(true);

    const host = await fixture<TestShortcutHost>(`<test-shortcut-host></test-shortcut-host>`);
    const isMac = /mac/iu.test(navigator.userAgent);
    const fire = () =>
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          metaKey: isMac,
          ctrlKey: !isMac,
          bubbles: true,
          cancelable: true,
        }),
      );

    fire();
    expect(host.count).toBe(1);

    const overlay = await fixture<TestScopeOverlay>(`<test-scope-overlay></test-scope-overlay>`);
    fire();
    expect(host.count).toBe(1);

    overlay.scope.setActive(false);
    fire();
    expect(host.count).toBe(2);
  });

  it("performs zero querySelectorAll calls on document or shadow roots during non-matching keystrokes", async () => {
    const manager = new ShortcutManager();
    const shadowHost = document.createElement("div");
    const shadowRoot = shadowHost.attachShadow({ mode: "open" });
    shadowRoot.innerHTML = `<input type="text" />`;
    document.body.appendChild(shadowHost);

    const input = shadowRoot.querySelector("input")!;
    const docSpy = vi.spyOn(document, "querySelectorAll");
    const shadowSpy = vi.spyOn(shadowRoot, "querySelectorAll");

    const unregisters = [
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Mod+K",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {},
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Mod+Shift+P",
        enabled: true,
        phase: "capture",
        onTrigger: () => {},
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Alt+1",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {},
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "?",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {},
      }),
    ];
    const deactivateScope = manager.activateScope("overlay-1", ROOT_SCOPE_ID);

    try {
      docSpy.mockClear();
      shadowSpy.mockClear();

      // Non-matching key not in key index
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "a",
          code: "KeyA",
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
      // Key present in index ("k") but without required modifier
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "k",
          code: "KeyK",
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
      // Composing event on a matching key
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "?",
          isComposing: true,
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
      // Already default-prevented event on a matching key
      const prevented = new KeyboardEvent("keydown", {
        key: "?",
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      prevented.preventDefault();
      input.dispatchEvent(prevented);

      expect(docSpy).not.toHaveBeenCalled();
      expect(shadowSpy).not.toHaveBeenCalled();
    } finally {
      docSpy.mockRestore();
      shadowSpy.mockRestore();
      deactivateScope();
      for (const unreg of unregisters) unreg();
      shadowHost.remove();
      manager.resetForTesting();
    }
  });

  it("supports modifier chords, event.code fallback (Key* and Digit*), and ignoreShift punctuation", () => {
    const manager = new ShortcutManager();
    const isMac = isMacPlatform();
    const triggered: string[] = [];

    const unregs = [
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Mod+Shift+K",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {
          triggered.push("mod-shift-k");
        },
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Alt+K",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {
          triggered.push("alt-k");
        },
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Alt+1",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {
          triggered.push("alt-1");
        },
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "?",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {
          triggered.push("question");
        },
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "/",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {
          triggered.push("slash");
        },
      }),
    ];

    try {
      // Mod+Shift+K
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "K",
          code: "KeyK",
          metaKey: isMac,
          ctrlKey: !isMac,
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      // Alt+K with macOS dead/composed key character ("˚"), matched via event.code "KeyK"
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "˚",
          code: "KeyK",
          altKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      // Alt+1 with composed key character ("¡"), matched via event.code "Digit1"
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "¡",
          code: "Digit1",
          altKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      // ignoreShift punctuation "?" pressed with shiftKey: true
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "?",
          code: "Slash",
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      // ignoreShift punctuation "/" pressed without shift
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "/",
          code: "Slash",
          shiftKey: false,
          bubbles: true,
          cancelable: true,
        }),
      );

      expect(triggered).toEqual(["mod-shift-k", "alt-k", "alt-1", "question", "slash"]);
    } finally {
      for (const unreg of unregs) unreg();
      manager.resetForTesting();
    }
  });

  it("enforces allowInInput, allowRepeat, priority, phase, and suppressWhenBlocked", () => {
    const manager = new ShortcutManager();
    const isMac = isMacPlatform();
    const input = document.createElement("input");
    document.body.appendChild(input);

    const events: string[] = [];
    const onTriggeredSpy = vi.fn();

    const unregs = [
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "g",
        enabled: true,
        phase: "bubble",
        allowInInput: false,
        onTrigger: () => {
          events.push("plain-g");
        },
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Mod+S",
        enabled: true,
        phase: "bubble",
        priority: 1,
        allowRepeat: false,
        onTrigger: () => {
          events.push("low-priority");
        },
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Mod+S",
        enabled: true,
        phase: "bubble",
        priority: 10,
        allowRepeat: false,
        onTrigger: () => {
          events.push("high-priority");
        },
        onTriggered: onTriggeredSpy,
      }),
      manager.registerShortcut({
        scopeId: ROOT_SCOPE_ID,
        keys: "Mod+R",
        enabled: true,
        phase: "bubble",
        allowRepeat: true,
        onTrigger: () => {
          events.push("repeat-allowed");
        },
      }),
    ];

    try {
      // Unmodified shortcut blocked in input when allowInInput is false
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "g", bubbles: true, cancelable: true }),
      );
      expect(events).toEqual([]);

      // Fires outside input
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key: "g", bubbles: true, cancelable: true }),
      );
      expect(events).toEqual(["plain-g"]);

      // Priority ordering + onTriggered
      const modS = new KeyboardEvent("keydown", {
        key: "s",
        metaKey: isMac,
        ctrlKey: !isMac,
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(modS);
      expect(events).toEqual(["plain-g", "high-priority"]);
      expect(modS.defaultPrevented).toBe(true);
      expect(onTriggeredSpy).toHaveBeenCalledTimes(1);

      // Repeat blocked when allowRepeat is false (still prevents default)
      const repeatS = new KeyboardEvent("keydown", {
        key: "s",
        metaKey: isMac,
        ctrlKey: !isMac,
        repeat: true,
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(repeatS);
      expect(events).toEqual(["plain-g", "high-priority"]);
      expect(repeatS.defaultPrevented).toBe(true);

      // Repeat allowed when allowRepeat is true
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "r",
          metaKey: isMac,
          ctrlKey: !isMac,
          repeat: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(events).toEqual(["plain-g", "high-priority", "repeat-allowed"]);

      // suppressWhenBlocked: active overlay blocks root Mod+S and prevents default in capture
      const deactivateOverlay = manager.activateScope("overlay-a", ROOT_SCOPE_ID);
      const blockedModS = new KeyboardEvent("keydown", {
        key: "s",
        metaKey: isMac,
        ctrlKey: !isMac,
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(blockedModS);
      expect(events).toEqual(["plain-g", "high-priority", "repeat-allowed"]);
      expect(blockedModS.defaultPrevented).toBe(true);

      // If top scope has its own bubble shortcut for Mod+S, capture does NOT suppress it
      const unregOverlayS = manager.registerShortcut({
        scopeId: "overlay-a",
        keys: "Mod+S",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {
          events.push("overlay-s");
        },
      });
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "s",
          metaKey: isMac,
          ctrlKey: !isMac,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(events).toEqual(["plain-g", "high-priority", "repeat-allowed", "overlay-s"]);

      unregOverlayS();
      deactivateOverlay();
    } finally {
      for (const unreg of unregs) unreg();
      input.remove();
      manager.resetForTesting();
    }
  });

  it("resolves nested scopes, tie-breaking, orphans, and cycles in getTopScopeId()", () => {
    const manager = new ShortcutManager();
    try {
      expect(manager.getTopScopeId()).toBe(ROOT_SCOPE_ID);

      // Nested chain: root -> a -> b
      const offA = manager.activateScope("a", ROOT_SCOPE_ID);
      const offB = manager.activateScope("b", "a");
      expect(manager.getTopScopeId()).toBe("b");

      // Sibling c under root (higher order than b)
      const offC = manager.activateScope("c", ROOT_SCOPE_ID);
      expect(manager.getTopScopeId()).toBe("c");

      // Re-activating a bumps a's order above c, so leaf b's chainMaxOrder beats c
      manager.activateScope("a", ROOT_SCOPE_ID);
      expect(manager.getTopScopeId()).toBe("b");

      // Orphaned scope whose parent is not active is ignored
      const offOrphan = manager.activateScope("orphan", "missing-parent");
      expect(manager.getTopScopeId()).toBe("b");

      // Cyclic scopes are ignored
      const offCycle1 = manager.activateScope("cycle-1", "cycle-2");
      const offCycle2 = manager.activateScope("cycle-2", "cycle-1");
      expect(manager.getTopScopeId()).toBe("b");

      offCycle2();
      offCycle1();
      offOrphan();
      offC();
      offB();
      offA();
      expect(manager.getTopScopeId()).toBe(ROOT_SCOPE_ID);
    } finally {
      manager.resetForTesting();
    }
  });

  it("handles Escape via canScopeHandleEscape with explicit event and activeEscapeEvent", () => {
    const manager = new ShortcutManager();
    const claimA = Symbol("a");
    const claimB = Symbol("b");
    const offParent = manager.activateScope("parent", ROOT_SCOPE_ID);
    const offChild = manager.activateScope("child", "parent");

    try {
      // Dispatch Escape on window with no Escape shortcuts registered: activeEscapeEvent is tracked
      const escEvent = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(escEvent);

      // Non-top scope cannot handle Escape
      expect(manager.canScopeHandleEscape("parent", undefined, { claimToken: claimA })).toBe(false);
      // Top scope can handle Escape without passing the event (uses activeEscapeEvent)
      expect(manager.canScopeHandleEscape("child", undefined, { claimToken: claimB })).toBe(true);
      // Re-checking with same claimToken returns true
      expect(manager.canScopeHandleEscape("child", escEvent, { claimToken: claimB })).toBe(true);
      // Different claimToken on same event returns false
      expect(manager.canScopeHandleEscape("child", escEvent, { claimToken: claimA })).toBe(false);

      // Explicit Escape event when a bubble Escape shortcut exists on the top scope
      const unregEsc = manager.registerShortcut({
        scopeId: "child",
        keys: "Escape",
        enabled: true,
        phase: "bubble",
        onTrigger: () => {},
      });
      const escEvent2 = new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      expect(manager.canScopeHandleEscape("child", escEvent2)).toBe(false);
      expect(
        manager.canScopeHandleEscape("child", escEvent2, { ignoreScopeRegistrations: true }),
      ).toBe(true);
      unregEsc();
    } finally {
      offChild();
      offParent();
      manager.resetForTesting();
    }
  });

  it("blocks shortcuts when external <dialog open> or [aria-modal='true'] is focused, on composedPath, or registered without DOM crawls", () => {
    const manager = new ShortcutManager();
    const isMac = isMacPlatform();
    let count = 0;

    const unreg = manager.registerShortcut({
      scopeId: ROOT_SCOPE_ID,
      keys: "Mod+K",
      enabled: true,
      phase: "bubble",
      onTrigger: () => {
        count += 1;
      },
    });

    const fireModK = (target: EventTarget = window) =>
      target.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "k",
          metaKey: isMac,
          ctrlKey: !isMac,
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );

    const lightDialog = document.createElement("dialog");
    const lightBtn = document.createElement("button");
    lightDialog.appendChild(lightBtn);
    const shadowHost = document.createElement("div");
    const shadowRoot = shadowHost.attachShadow({ mode: "open" });
    const shadowModal = document.createElement("div");
    shadowModal.setAttribute("aria-modal", "true");
    const shadowBtn = document.createElement("button");
    shadowModal.appendChild(shadowBtn);
    const unfocusedModal = document.createElement("div");
    unfocusedModal.setAttribute("aria-modal", "true");

    const qsaDocSpy = vi.spyOn(document, "querySelectorAll");
    const qsaShadowSpy = vi.spyOn(shadowRoot, "querySelectorAll");

    try {
      fireModK();
      expect(count).toBe(1);

      // Focused external light-DOM <dialog open> blocks shortcut
      lightDialog.setAttribute("open", "");
      document.body.appendChild(lightDialog);
      lightBtn.focus();
      fireModK(lightBtn);
      expect(count).toBe(1);

      // Managed scope attribute on the dialog does NOT block
      lightDialog.setAttribute(LUSTROUS_SHORTCUT_SCOPE_ATTR, "");
      fireModK(lightBtn);
      expect(count).toBe(2);
      lightDialog.remove();

      // Focused external shadow-DOM [aria-modal="true"] blocks shortcut
      shadowRoot.appendChild(shadowModal);
      document.body.appendChild(shadowHost);
      shadowBtn.focus();
      fireModK(shadowBtn);
      expect(count).toBe(2);

      // Removing shadow modal unblocks shortcut
      shadowModal.remove();
      fireModK();
      expect(count).toBe(3);

      // Unfocused external modal registered via registerExternalModal blocks window shortcuts
      document.body.appendChild(unfocusedModal);
      registerExternalModal(unfocusedModal);
      fireModK();
      expect(count).toBe(3);

      unregisterExternalModal(unfocusedModal);
      fireModK();
      expect(count).toBe(4);

      // Zero full-DOM or shadow-root crawls during matching shortcuts or Escape checks
      const offScope = manager.activateScope("panel");
      expect(
        manager.canScopeHandleEscape(
          "panel",
          new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
        ),
      ).toBe(true);
      offScope();
      expect(qsaDocSpy).not.toHaveBeenCalled();
      expect(qsaShadowSpy).not.toHaveBeenCalled();
    } finally {
      qsaDocSpy.mockRestore();
      qsaShadowSpy.mockRestore();
      unregisterExternalModal(unfocusedModal);
      unreg();
      lightDialog.remove();
      shadowHost.remove();
      unfocusedModal.remove();
      manager.resetForTesting();
    }
  });
});
