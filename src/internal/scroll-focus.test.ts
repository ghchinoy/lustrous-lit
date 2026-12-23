import { css, html, LitElement } from "lit";
import { query } from "lit/decorators.js";
import { describe, expect, it } from "vitest";
import { fixture } from "../test/fixture.js";
import { LustrousScrollFocusController, scrollFocusRingCss } from "./scroll-focus.js";
import { toCss } from "./style-gen.js";

const HOST_TAG = "test-scroll-focus-host";

class TestScrollFocusHost extends LitElement {
  static override styles = [
    css`
      .box {
        width: 120px;
        height: 80px;
        overflow: auto;
      }
      .hidden-box {
        width: 120px;
        height: 80px;
        overflow: hidden;
      }
    `,
    toCss(scrollFocusRingCss(".box")),
  ];

  @query(".box") boxEl?: HTMLDivElement;
  @query(".hidden-box") hiddenEl?: HTMLDivElement;

  threshold = 1;

  readonly scrollFocus = new LustrousScrollFocusController(this, {
    targets: {
      box: () => this.boxEl,
      hidden: () => this.hiddenEl,
    },
    threshold: () => this.threshold,
  });

  protected override render() {
    return html`
      <div class="box" tabindex=${this.scrollFocus.tabIndex("box")}><slot @slotchange=${() => this.scrollFocus.measure()}></slot></div>
      <div class="hidden-box" tabindex=${this.scrollFocus.tabIndex("hidden")}><div style="height: 300px">Hidden</div></div>
    `;
  }
}

if (!customElements.get(HOST_TAG)) {
  customElements.define(HOST_TAG, TestScrollFocusHost);
}

describe("LustrousScrollFocusController", () => {
  it("sets tabindex='0' only on overflowing auto/scroll containers and omits it when content fits or overflow is hidden", async () => {
    const el = await fixture<TestScrollFocusHost>(`<${HOST_TAG}><div id="content" style="height: 40px">Short</div></${HOST_TAG}>`);
    await el.updateComplete;

    expect(el.boxEl!.hasAttribute("tabindex")).toBe(false);
    expect(el.hiddenEl!.hasAttribute("tabindex")).toBe(false);

    // Grow content vertically beyond 80px container height.
    const content = el.querySelector<HTMLElement>("#content")!;
    content.style.height = "240px";
    await expect.poll(() => el.boxEl!.getAttribute("tabindex")).toBe("0");
    expect(el.scrollFocus.canScrollY("box")).toBe(true);
    expect(el.scrollFocus.canScrollX("box")).toBe(false);
    expect(el.hiddenEl!.hasAttribute("tabindex")).toBe(false);

    // Shrink vertically back to fit, then overflow horizontally.
    content.style.height = "40px";
    await expect.poll(() => el.boxEl!.hasAttribute("tabindex")).toBe(false);

    content.style.width = "300px";
    await expect.poll(() => el.boxEl!.getAttribute("tabindex")).toBe("0");
    expect(el.scrollFocus.canScrollX("box")).toBe(true);
    expect(el.scrollFocus.canScrollY("box")).toBe(false);

    // Disconnect cleanly without errors.
    el.remove();
    expect(() => el.scrollFocus.measure()).not.toThrow();
  });

  it("respects custom pixel threshold", async () => {
    const el = await fixture<TestScrollFocusHost>(`<${HOST_TAG}><div style="height: 82px">Barely tall</div></${HOST_TAG}>`);
    el.threshold = 4;
    el.scrollFocus.measure();
    await el.updateComplete;
    expect(el.boxEl!.hasAttribute("tabindex")).toBe(false);

    el.threshold = 0;
    el.scrollFocus.measure();
    await expect.poll(() => el.boxEl!.getAttribute("tabindex")).toBe("0");
  });
});
