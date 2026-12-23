import { css as litCss, html } from "lit";
import { customElement } from "lit/decorators.js";
import { afterEach, describe, expect, it } from "vitest";
import { css, fixture, setViewport } from "../test/fixture.js";
import {
  LustrousElement,
  lustrousBase,
  lustrousFocusRing,
  lustrousStateLayer,
} from "./index.js";
import { _setWebKitEnginePredicateForTest, isWebKitEngine } from "./lustrous-element.js";

const sharedBreakpointCss = litCss`
  @media (max-width: 768px) {
    :host {
      --test-bp-mobile: 1;
    }
  }
`;

const nonBreakpointMediaCss = litCss`
  @media (forced-colors: active) {
    :host {
      outline: 1px solid CanvasText;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :host {
      transition: none;
    }
  }
  @media (max-height: 480px) {
    :host {
      min-height: 0;
    }
  }
`;

const shellBreakpointCss = litCss`
  @media (max-width: 959.98px) {
    :host {
      --test-bp-shell: 1;
    }
  }
`;

const responsiveStyleCss = litCss`
  :host {
    display: block;
    padding-top: 24px;
    margin-top: 0px;
  }
  @media (max-width: 959.98px) {
    :host {
      margin-top: 12px;
    }
  }
  @media (max-width: 768px) {
    :host {
      padding-top: 8px;
    }
  }
`;

@customElement("test-lustrous-probe")
class TestLustrousProbe extends LustrousElement {
  static override styles = [lustrousBase];
  override render() {
    return html`<slot></slot>`;
  }
}

@customElement("test-lustrous-bp-a")
class TestLustrousBpA extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousStateLayer,
    nonBreakpointMediaCss,
    sharedBreakpointCss,
  ];
  override render() {
    return html`<slot></slot>`;
  }
}

@customElement("test-lustrous-bp-b")
class TestLustrousBpB extends LustrousElement {
  static override styles = [lustrousBase, sharedBreakpointCss, shellBreakpointCss];
  override render() {
    return html`<slot></slot>`;
  }
}

@customElement("test-lustrous-no-bp")
class TestLustrousNoBp extends LustrousElement {
  static override styles = [
    lustrousBase,
    lustrousFocusRing,
    lustrousStateLayer,
    nonBreakpointMediaCss,
  ];
  override render() {
    return html`<slot></slot>`;
  }
}

@customElement("test-lustrous-responsive")
class TestLustrousResponsive extends LustrousElement {
  static override styles = [lustrousBase, responsiveStyleCss];
  override render() {
    return html`<slot></slot>`;
  }
}

function spySheetMutations() {
  const inserted: CSSStyleSheet[] = [];
  const deleted: CSSStyleSheet[] = [];
  const origInsert = CSSStyleSheet.prototype.insertRule;
  const origDelete = CSSStyleSheet.prototype.deleteRule;

  CSSStyleSheet.prototype.insertRule = function (...args) {
    inserted.push(this);
    return origInsert.apply(this, args);
  };
  CSSStyleSheet.prototype.deleteRule = function (...args) {
    deleted.push(this);
    return origDelete.apply(this, args);
  };

  return {
    inserted,
    deleted,
    reset() {
      inserted.length = 0;
      deleted.length = 0;
    },
    restore() {
      CSSStyleSheet.prototype.insertRule = origInsert;
      CSSStyleSheet.prototype.deleteRule = origDelete;
    },
  };
}

describe("isWebKitEngine", () => {
  it("matches Safari, iOS WebKit browsers, and Playwright WebKit", () => {
    const webkitUAs = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.0.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/130.0 Mobile/15E148 Safari/605.1.15",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/130.0.0.0 Mobile/15E148 Safari/605.1.15",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
    ];
    for (const userAgent of webkitUAs) {
      expect(isWebKitEngine({ userAgent }), userAgent).toBe(true);
    }
  });

  it("returns false for Chromium, Blink, Firefox, and SSR runtimes", () => {
    const nonWebKitUAs = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/130.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chromium/130.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/114.0.0.0",
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0",
      "Mozilla/5.0 (Android 14; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0",
      "",
    ];
    for (const userAgent of nonWebKitUAs) {
      expect(isWebKitEngine({ userAgent }), userAgent).toBe(false);
    }
    expect(isWebKitEngine(undefined)).toBe(false);
  });
});

describe("LustrousElement", () => {
  afterEach(() => {
    _setWebKitEnginePredicateForTest();
  });

  it("auto-installs the theme on first connect and respects [hidden]", async () => {
    const el = await fixture<TestLustrousProbe>(`<test-lustrous-probe>hi</test-lustrous-probe>`);
    expect(css(el, "--lustrous-space-m")).toBe("12px");
    el.hidden = true;
    expect(css(el, "display")).toBe("none");
  });

  it("performs zero CSSOM sheet mutations across breakpoints on Chromium and Firefox", async () => {
    if (isWebKitEngine(navigator)) return;

    await setViewport(1200, 800);
    await fixture<TestLustrousBpA>(`<test-lustrous-bp-a></test-lustrous-bp-a>`);
    await fixture<TestLustrousBpB>(`<test-lustrous-bp-b></test-lustrous-bp-b>`);
    await fixture<TestLustrousNoBp>(`<test-lustrous-no-bp></test-lustrous-no-bp>`);

    const spy = spySheetMutations();
    try {
      await setViewport(800, 800);
      await setViewport(600, 800);
      await setViewport(1200, 800);
      expect(spy.inserted.length).toBe(0);
      expect(spy.deleted.length).toBe(0);
    } finally {
      spy.restore();
    }
  });

  it("deduplicates shared sheets, filters non-breakpoint sheets, and lazily refreshes on reconnect under WebKit", async () => {
    _setWebKitEnginePredicateForTest(() => true);
    await setViewport(1200, 800);

    const a1 = await fixture<TestLustrousBpA>(`<test-lustrous-bp-a></test-lustrous-bp-a>`);
    const a2 = await fixture<TestLustrousBpA>(`<test-lustrous-bp-a></test-lustrous-bp-a>`);
    const b1 = await fixture<TestLustrousBpB>(`<test-lustrous-bp-b></test-lustrous-bp-b>`);
    await fixture<TestLustrousNoBp>(`<test-lustrous-no-bp></test-lustrous-no-bp>`);

    const sharedSheet = sharedBreakpointCss.styleSheet!;
    const shellSheet = shellBreakpointCss.styleSheet!;
    const excludedSheets = new Set([
      lustrousBase.styleSheet!,
      lustrousFocusRing.styleSheet!,
      lustrousStateLayer.styleSheet!,
      nonBreakpointMediaCss.styleSheet!,
    ]);

    const spy = spySheetMutations();
    try {
      // Simultaneous crossing of both 959.98px and 768px coalesces into one pass
      await setViewport(600, 800);

      expect(spy.inserted.filter((s) => s === sharedSheet)).toHaveLength(1);
      expect(spy.deleted.filter((s) => s === sharedSheet)).toHaveLength(1);
      expect(spy.inserted.filter((s) => s === shellSheet)).toHaveLength(1);
      expect(spy.deleted.filter((s) => s === shellSheet)).toHaveLength(1);
      for (const excluded of excludedSheets) {
        expect(spy.inserted.includes(excluded)).toBe(false);
        expect(spy.deleted.includes(excluded)).toBe(false);
      }
      expect(spy.inserted).toHaveLength(2);
      expect(spy.deleted).toHaveLength(2);

      // Disconnect class B while class A remains connected
      b1.parentElement?.remove();
      spy.reset();

      await setViewport(1200, 800);
      expect(spy.inserted).toEqual([sharedSheet]);
      expect(spy.deleted).toEqual([sharedSheet]);

      // Reconnecting class B after the crossing lazily touches only its stale sheet once
      spy.reset();
      const b2 = await fixture<TestLustrousBpB>(`<test-lustrous-bp-b></test-lustrous-bp-b>`);
      expect(spy.inserted).toEqual([shellSheet]);
      expect(spy.deleted).toEqual([shellSheet]);

      // Disconnect all breakpoint-using elements -> 0 mutations while disconnected
      a1.parentElement?.remove();
      a2.parentElement?.remove();
      b2.parentElement?.remove();
      spy.reset();

      await setViewport(600, 800);
      expect(spy.inserted).toHaveLength(0);
      expect(spy.deleted).toHaveLength(0);

      // Reconnecting class A after a detached crossing detects the change and refreshes once
      await fixture<TestLustrousBpA>(`<test-lustrous-bp-a></test-lustrous-bp-a>`);
      expect(spy.inserted).toEqual([sharedSheet]);
      expect(spy.deleted).toEqual([sharedSheet]);
    } finally {
      spy.restore();
      await setViewport(1200, 800);
    }
  });

  it("leaves immutable stylesheets untouched without throwing", async () => {
    _setWebKitEnginePredicateForTest(() => true);
    await setViewport(1200, 800);
    await fixture<TestLustrousBpA>(`<test-lustrous-bp-a></test-lustrous-bp-a>`);

    const sharedSheet = sharedBreakpointCss.styleSheet!;
    const origInsert = sharedSheet.insertRule;
    sharedSheet.insertRule = () => {
      throw new DOMException("Sheet is immutable", "NotAllowedError");
    };

    try {
      await expect(setViewport(600, 800)).resolves.toBeUndefined();
    } finally {
      sharedSheet.insertRule = origInsert;
      await setViewport(1200, 800);
    }
  });

  it("applies updated responsive styles when reconnecting after a viewport resize", async () => {
    await setViewport(1200, 800);
    const initial = await fixture<TestLustrousResponsive>(
      `<test-lustrous-responsive></test-lustrous-responsive>`,
    );
    expect(css(initial, "padding-top")).toBe("24px");
    expect(css(initial, "margin-top")).toBe("0px");

    // Disconnect completely before resizing across both 959.98px and 768px
    initial.parentElement?.remove();

    try {
      await setViewport(600, 800);
      const reconnected = await fixture<TestLustrousResponsive>(
        `<test-lustrous-responsive></test-lustrous-responsive>`,
      );
      expect(css(reconnected, "padding-top")).toBe("8px");
      expect(css(reconnected, "margin-top")).toBe("12px");
    } finally {
      await setViewport(1200, 800);
    }
  });
});
