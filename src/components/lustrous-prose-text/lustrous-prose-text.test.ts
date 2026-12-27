import { afterEach, describe, expect, it, vi } from "vitest";
import { css, fixture } from "../../test/fixture.js";
import "../lustrous-box/lustrous-box.js";
import "./lustrous-prose-text.js";
import * as bidi from "../../internal/bidi.js";
import {
  countProseWords,
  estimateProseDirection,
  findTechnicalLtrRanges,
  getDocumentDirection,
  LustrousProseDirectionScope,
  type LustrousProseText,
  reconnectProseScopes,
  renderIsolatedTechnicalTokens,
  resolveDirection,
  resolveLanguageDirection,
} from "./lustrous-prose-text.js";

vi.mock("../../internal/bidi.js", { spy: true });

function extractRangeTexts(text: string): string[] {
  return findTechnicalLtrRanges(text).map((range) => text.slice(range.start, range.end));
}

describe("bidi prose direction estimation", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("dir");
  });

  it("resolves mixed-script sentences by prose word ratio instead of first-strong character", () => {
    expect(estimateProseDirection("PostgreSQL הוא בסיס נתונים מעולה לצוותים שעובדים בענן.")).toBe("rtl");
    expect(estimateProseDirection("TypeScript היא שפה פופולרית לפיתוח ממשקים.")).toBe("rtl");
    expect(estimateProseDirection("מדריך ל-OpenTelemetry Collector")).toBe("rtl");
    expect(estimateProseDirection('שלום means "peace" in Hebrew and appears in multilingual glossaries.')).toBe(
      "ltr",
    );
  });

  it("strips URLs, emails, file paths, and BiDi control chars before counting prose words", () => {
    expect(
      estimateProseDirection(
        "ראה https://example.com/a/b/c/d/e או שלח דואר אל docs@example.com בתיקייה /usr/local/share/doc",
      ),
    ).toBe("rtl");
    expect(estimateProseDirection("בדוק ב-/usr/local/bin את ההגדרות")).toBe("rtl");
    expect(estimateProseDirection("\uFEFFEditorial manual")).toBe("ltr");
    expect(estimateProseDirection("\u200Eשלום עולם")).toBe("rtl");
    expect(countProseWords("https://example.com/foo/bar 12345 1.")).toEqual({
      rtlWords: 0,
      ltrWords: 0,
    });
    expect(
      countProseWords(
        '(user.name+tag@example.co.uk) "docs@sub_domain.my-host.co.uk" src/components/button.ts. (src/components/button.ts),',
      ),
    ).toEqual({
      rtlWords: 0,
      ltrWords: 0,
    });
    expect(
      estimateProseDirection(
        "ראה (user.name+tag@example.co.uk) או בדוק בתיקייה src/components/button.ts.",
      ),
    ).toBe("rtl");
    expect(countProseWords("yes/no")).toEqual({
      rtlWords: 0,
      ltrWords: 2,
    });
  });

  it("strips non-prose tokens in linear time on adversarial punctuation inputs", () => {
    const emailPayload = "a.".repeat(20000) + "@";
    const pathPayload = "a.".repeat(20000) + "/a";
    const domainPayload = "a@" + "a.".repeat(20000) + "1";

    for (const [payload, expectedLtrWords] of [
      [emailPayload, 1],
      [pathPayload, 2],
      [domainPayload, 1],
    ] as const) {
      const start = performance.now();
      expect(countProseWords(payload)).toEqual({
        rtlWords: 0,
        ltrWords: expectedLtrWords,
      });
      expect(estimateProseDirection(payload)).toBe("ltr");
      expect(performance.now() - start).toBeLessThan(50);
    }
  });

  it("treats standalone digits, list markers, and Arabic-Indic digits as neutral", () => {
    expect(estimateProseDirection("1.")).toBe("neutral");
    expect(estimateProseDirection("2026-11-14")).toBe("neutral");
    expect(estimateProseDirection("١٢٣٤٥")).toBe("neutral");
    expect(resolveDirection("neutral", "rtl")).toBe("rtl");

    document.documentElement.setAttribute("dir", "rtl");
    expect(getDocumentDirection()).toBe("rtl");
    expect(resolveDirection("neutral")).toBe("rtl");
  });

  it("resolves BCP-47 language tags while protecting pure opposite-script text", () => {
    expect(resolveLanguageDirection("he", "123")).toBe("rtl");
    expect(resolveLanguageDirection("ar-EG", "مرحبا")).toBe("rtl");
    expect(resolveLanguageDirection("az-Arab", "123")).toBe("rtl");
    expect(resolveLanguageDirection("ar-Latn", "123")).toBe("ltr");
    expect(resolveLanguageDirection("ar-u-nu-latn", "123")).toBe("rtl");
    expect(resolveLanguageDirection("ar", "Pure English glossary entry")).toBe("ltr");
  });
});

describe("technical-token BiDi isolation", () => {
  it("leaves plain LTR words, multi-word product names, versions, and prose lists unwrapped in RTL", () => {
    expect(findTechnicalLtrRanges("OpenTelemetry Collector הוא כלי מעולה.")).toEqual([]);
    expect(
      findTechnicalLtrRanges(
        "ספריות פופולריות (כמו Lit) כוללות את Lit, Preact, Solid לפיתוח Web.",
      ),
    ).toEqual([]);
    expect(findTechnicalLtrRanges("התקן את Node.js בגרסה v22.0 עם Web Inspector (F12) היום.")).toEqual([]);
    expect(findTechnicalLtrRanges("האם למדת TypeScript?")).toEqual([]);
  });

  it("isolates technical tokens with dangling operators, attached brackets, tags, prefixes, and digit-hyphen-LTR compounds", () => {
    expect(extractRangeTexts("מדריך פיתוח ב-C++ ו-C# עם קריאה לפונקציה foo() עכשיו.")).toEqual([
      "C++",
      "C#",
      "foo()",
    ]);

    expect(
      extractRangeTexts("הרכיב <Outlet /> טוען את ל-/usr/local/bin מתוך $HOME עם render(a, b)."),
    ).toEqual(["<Outlet />", "/usr/local/bin", "$HOME", "render(a, b)"]);

    expect(extractRangeTexts("הזרם events$ והמשתנה foo$bar פעילים.")).toEqual(["events$", "foo$bar"]);

    expect(extractRangeTexts("نموذج 3-D ومعالج 64-bit سريع.")).toEqual(["3-D", "64-bit"]);
  });

  it("groups contiguous LTR phrases when a token in the phrase is technical", () => {
    expect(extractRangeTexts("התקן את GNU Compiler C++ 2024 או הרץ git commit --amend כעת.")).toEqual([
      "GNU Compiler C++ 2024",
      "git commit --amend",
    ]);

    expect(extractRangeTexts("התקן את C++ (2023) עם מהדר Clang (C++) מהיר.")).toEqual([
      "C++ (2023)",
      "Clang (C++)",
    ]);
  });

  it("handles balanced brackets, mixed bracket types, stray angle comparisons, and segment boundaries", () => {
    expect(extractRangeTexts("בדוק את foo(bar) ו-arr[0] ו-Map<string, number> עכשיו.")).toEqual([
      "foo(bar)",
      "arr[0]",
      "Map<string, number>",
    ]);
    expect(extractRangeTexts("ערך a([)] תקין")).toEqual(["a([)]"]);
    expect(extractRangeTexts("השוואה 1 < 2 עם foo(bar) ו-C++ (x > 0) עובדת")).toEqual([
      "foo(bar)",
      "C++ (x > 0)",
    ]);
    expect(extractRangeTexts("בדיקה [ b( c(d) ] ) סיום")).toEqual(["c(d)"]);
    expect(findTechnicalLtrRanges("foo(\nbar)")).toEqual([]);
    expect(findTechnicalLtrRanges("foo(א)")).toEqual([]);
  });

  it("completes in linear time on repeated unclosed and interleaved brackets", () => {
    const payloads = [
      "א " + "a(".repeat(8000),
      "a (".repeat(8000),
      "א " + "a[".repeat(8000),
      "a [".repeat(8000),
      "א " + "a{".repeat(8000),
      "א " + "a<".repeat(8000),
      "א " + "a([".repeat(4000) + ")".repeat(4000),
      "א [ " + "b(".repeat(4000) + "]" + ")".repeat(4000),
      "א a < " + "b(".repeat(4000) + ">" + ")".repeat(4000),
    ];

    for (const payload of payloads) {
      const start = performance.now();
      expect(findTechnicalLtrRanges(payload)).toEqual([]);
      expect(renderIsolatedTechnicalTokens(payload, "rtl")).toBe(payload);
      const elapsedMs = performance.now() - start;
      expect(elapsedMs).toBeLessThan(100);
    }
  });

  it("bounds recursion depth on deeply nested parenthetical RTL text without throwing RangeError", () => {
    const depth = 4500;
    const payloads = [
      "\u05d0 ".repeat(depth) + "a (".repeat(depth) + "a" + ")".repeat(depth),
      "\u05d0 ".repeat(depth) + "a [".repeat(depth) + "a" + "]".repeat(depth),
      "\u05d0 ".repeat(depth) + "a (a [".repeat(depth / 2) + "a" + "])".repeat(depth / 2),
    ];

    for (const payload of payloads) {
      expect(estimateProseDirection(payload)).toBe("rtl");
      const start = performance.now();
      expect(findTechnicalLtrRanges(payload)).toEqual([]);
      expect(renderIsolatedTechnicalTokens(payload, "rtl")).toBe(payload);
      const elapsedMs = performance.now() - start;
      expect(elapsedMs).toBeLessThan(100);
    }

    // Shallow nested parentheticals still isolate inner technical tokens.
    expect(extractRangeTexts("בדוק את Wrapper (Clang [C++]) עכשיו.")).toEqual([
      "Wrapper (Clang [C++])",
    ]);
  });
});

describe("lustrous-prose-text and lustrous-prose-direction-scope", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("dir");
  });

  it("resolves block direction on lustrous-prose-text and inline <bdi> isolation when truncated", async () => {
    const wrap = await fixture<HTMLElement>(`
      <div>
        <lustrous-prose-text id="block-prose" block>PostgreSQL הוא בסיס נתונים מעולה לצוותים בענן עם C++.</lustrous-prose-text>
        <lustrous-prose-text id="truncated-prose" wrap="truncate">מדריך ל-PostgreSQL עם C++</lustrous-prose-text>
        <lustrous-prose-text id="explicit-dir-truncated-prose" dir="rtl" wrap="truncate">12345</lustrous-prose-text>
        <lustrous-prose-text id="element-children-prose" block><span>PostgreSQL הוא בסיס נתונים מעולה לצוותים בענן.</span></lustrous-prose-text>
        <lustrous-prose-text id="numeric-prose" wrap="truncate">42</lustrous-prose-text>
        <lustrous-prose-text id="empty-prose" wrap="truncate"></lustrous-prose-text>
      </div>
    `);

    const block = wrap.querySelector<LustrousProseText>("#block-prose")!;
    await block.updateComplete;
    expect(block.getAttribute("dir")).toBe("rtl");
    const blockBdis = Array.from(block.shadowRoot!.querySelectorAll("bdi"));
    expect(blockBdis.map((el) => el.textContent)).toEqual(["C++"]);
    expect(blockBdis.every((el) => el.getAttribute("dir") === "ltr")).toBe(true);

    const truncated = wrap.querySelector<LustrousProseText>("#truncated-prose")!;
    await truncated.updateComplete;
    expect(truncated.hasAttribute("dir")).toBe(false);
    const outerBdi = truncated.shadowRoot!.querySelector('bdi[part="bdi"]');
    expect(outerBdi?.getAttribute("dir")).toBe("rtl");
    expect(outerBdi?.querySelector("bdi")?.textContent).toBe("C++");

    const explicitDirTruncated = wrap.querySelector<LustrousProseText>("#explicit-dir-truncated-prose")!;
    await explicitDirTruncated.updateComplete;
    expect(explicitDirTruncated.hasAttribute("dir")).toBe(false);
    expect(explicitDirTruncated.shadowRoot!.querySelector('bdi[part="bdi"]')?.getAttribute("dir")).toBe("rtl");

    const elementChildrenProse = wrap.querySelector<LustrousProseText>("#element-children-prose")!;
    await elementChildrenProse.updateComplete;
    expect(elementChildrenProse.getAttribute("dir")).toBe("rtl");

    const numeric = wrap.querySelector<LustrousProseText>("#numeric-prose")!;
    await numeric.updateComplete;
    expect(numeric.shadowRoot!.querySelector('bdi[part="bdi"]')?.getAttribute("dir")).toBe("ltr");
    expect(numeric.textContent).toBe("42");

    const empty = wrap.querySelector<LustrousProseText>("#empty-prose")!;
    await empty.updateComplete;
    expect(empty.shadowRoot!.querySelector("bdi")).toBeNull();
  });

  it("preserves parent-to-child upgrade order when scope stamps dir before or onto child prose", async () => {
    const scope = await fixture<LustrousProseDirectionScope>(`
      <lustrous-prose-direction-scope fallback-dir="ltr">
        <lustrous-prose-text id="direct-child" block>מדריך מפורט לעיבוד טקסט דו-כיווני בעברית מלאה</lustrous-prose-text>
      </lustrous-prose-direction-scope>
    `);
    const child = scope.querySelector<LustrousProseText>("#direct-child")!;
    await scope.updateComplete;
    await child.updateComplete;
    expect(child.resolvedDir).toBe("rtl");
    expect(child.getAttribute("dir")).toBe("rtl");
    expect(scope.effectiveDir).toBe("rtl");
  });

  it("inherits fallback direction for neutral text from enclosing lustrous-prose-direction-scope", async () => {
    const wrap = await fixture<HTMLElement>(`
      <lustrous-prose-direction-scope fallback-dir="rtl">
        <div>
          <lustrous-prose-text id="neutral-item" block>1.</lustrous-prose-text>
        </div>
      </lustrous-prose-direction-scope>
    `);
    const item = wrap.querySelector<LustrousProseText>("#neutral-item")!;
    await item.updateComplete;
    expect(item.getAttribute("dir")).toBe("rtl");
  });

  it("aggregates descendant prose word counts bottom-up in lustrous-prose-direction-scope and updates dynamically", async () => {
    const wrap = await fixture<HTMLElement>(`
      <lustrous-prose-direction-scope id="scope">
        <ul id="scoped-list">
          <li><lustrous-prose-text block>Pure English first bullet item</lustrous-prose-text></li>
          <li id="he1"><lustrous-prose-text block>פריט שני בעברית מלאה עם הסבר מפורט מאוד</lustrous-prose-text></li>
          <li id="he2"><lustrous-prose-text block>פריט שלישי בעברית מלאה עם פרטים נוספים</lustrous-prose-text></li>
        </ul>
      </lustrous-prose-direction-scope>
    `);
    const list = wrap.querySelector<HTMLElement>("#scoped-list")!;
    expect(list.getAttribute("dir")).toBe("rtl");

    wrap.querySelector("#he1")!.remove();
    wrap.querySelector("#he2")!.remove();
    expect(list.getAttribute("dir")).toBe("ltr");
  });

  it("aligns opposite-direction prose leaves and align-with-parent child scopes to the start edge when align-start is enabled", async () => {
    const wrap = await fixture<HTMLElement>(`
      <lustrous-prose-direction-scope align-start>
        <lustrous-box id="mixed-aligned-rtl-list">
          <div>
            <lustrous-prose-text id="ltr-item-in-rtl" block>PostgreSQL 17 (Stable)</lustrous-prose-text>
          </div>
          <div>
            <lustrous-prose-direction-scope align-with-parent>
              <lustrous-box id="composite-ltr-in-rtl">
                <lustrous-prose-text>C++ 23</lustrous-prose-text>
              </lustrous-box>
            </lustrous-prose-direction-scope>
          </div>
          <div>
            <lustrous-prose-direction-scope align-with-parent>
              <p id="native-dom-ltr-in-rtl">
                <lustrous-prose-text>Node.js</lustrous-prose-text>
              </p>
            </lustrous-prose-direction-scope>
          </div>
          <div>
            <lustrous-prose-text id="rtl-item-in-rtl" block>תמיכה מלאה במערכות ליבה מהירות במיוחד בעברית</lustrous-prose-text>
          </div>
        </lustrous-box>
      </lustrous-prose-direction-scope>
    `);

    const list = wrap.querySelector<HTMLElement>("#mixed-aligned-rtl-list")!;
    const ltrItem = wrap.querySelector<LustrousProseText>("#ltr-item-in-rtl")!;
    const compositeLtr = wrap.querySelector<HTMLElement>("#composite-ltr-in-rtl")!;
    const nativeLtr = wrap.querySelector<HTMLElement>("#native-dom-ltr-in-rtl")!;
    const rtlItem = wrap.querySelector<LustrousProseText>("#rtl-item-in-rtl")!;

    await ltrItem.updateComplete;
    await rtlItem.updateComplete;

    expect(list.getAttribute("dir")).toBe("rtl");
    expect(ltrItem.getAttribute("dir")).toBe("ltr");
    expect(compositeLtr.getAttribute("dir")).toBe("ltr");
    expect(nativeLtr.getAttribute("dir")).toBe("ltr");
    expect(rtlItem.getAttribute("dir")).toBe("rtl");

    expect(css(ltrItem, "text-align")).toBe("end");
    expect(css(compositeLtr, "text-align")).toBe("end");
    expect(css(nativeLtr, "text-align")).toBe("end");
    expect(rtlItem.hasAttribute("data-align-end")).toBe(false);
  });

  it("updates resolved direction when fallback-dir and child prose change and forwards through nested scopes", async () => {
    const outer = await fixture<LustrousProseDirectionScope>(`
      <lustrous-prose-direction-scope fallback-dir="ltr">
        <lustrous-box id="outer-scope">
          <lustrous-prose-direction-scope id="inner">
            <lustrous-box id="inner-scope">
              <lustrous-prose-text id="leaf-prose" block>English summary item</lustrous-prose-text>
            </lustrous-box>
          </lustrous-prose-direction-scope>
        </lustrous-box>
      </lustrous-prose-direction-scope>
    `);

    const outerBox = outer.querySelector<HTMLElement>("#outer-scope")!;
    const innerBox = outer.querySelector<HTMLElement>("#inner-scope")!;
    const leaf = outer.querySelector<LustrousProseText>("#leaf-prose")!;

    await outer.updateComplete;
    await leaf.updateComplete;

    expect(outerBox.getAttribute("dir")).toBe("ltr");
    expect(innerBox.getAttribute("dir")).toBe("ltr");
    expect(leaf.getAttribute("dir")).toBe("ltr");

    outer.fallbackDir = "rtl";
    leaf.textContent = "2026-11-14";
    await outer.updateComplete;
    await leaf.updateComplete;
    await new Promise((r) => setTimeout(r, 0));

    expect(outerBox.getAttribute("dir")).toBe("rtl");
    expect(innerBox.getAttribute("dir")).toBe("rtl");
    expect(leaf.getAttribute("dir")).toBe("rtl");
  });

  it("stops flat-tree direction scope traversal at data-lustrous-prose-direction-reset while keeping trigger slots attached", async () => {
    const wrap = await fixture<HTMLElement>(`
      <lustrous-prose-direction-scope id="outer" fallback-dir="rtl">
        <div id="outer-box">
          <lustrous-prose-text block>פיתוח מתקדם בעברית מלאה כדי לקבוע כיוון ראשי</lustrous-prose-text>
          <div id="overlay-host">
            <lustrous-prose-text slot="trigger" id="trigger-prose">123</lustrous-prose-text>
            <div id="overlay-body">
              <lustrous-prose-text id="overlay-neutral" block>456</lustrous-prose-text>
              <lustrous-prose-text id="overlay-ltr" block>English overlay message that must not change outer scope word counts</lustrous-prose-text>
            </div>
          </div>
        </div>
      </lustrous-prose-direction-scope>
    `);
    const host = wrap.querySelector<HTMLElement>("#overlay-host")!;
    const triggerProse = wrap.querySelector<LustrousProseText>("#trigger-prose")!;
    const overlayNeutral = wrap.querySelector<LustrousProseText>("#overlay-neutral")!;
    const overlayBody = wrap.querySelector<HTMLElement>("#overlay-body")!;
    const outerBox = wrap.querySelector<HTMLElement>("#outer-box")!;

    // Attach a shadow root with a trigger slot outside the reset boundary and a default slot inside it.
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<slot name="trigger"></slot><div data-lustrous-prose-direction-reset><slot></slot></div>`;
    reconnectProseScopes([triggerProse, overlayBody]);

    await triggerProse.updateComplete;
    await overlayNeutral.updateComplete;

    expect(overlayNeutral.getAttribute("dir")).toBe("ltr");
    expect(triggerProse.getAttribute("dir")).toBe("rtl");
    expect(outerBox.getAttribute("dir")).toBe("rtl");
  });

  it("skips synchronous CSR performUpdate on lustrous-prose-direction-scope while defer-hydration is set", async () => {
    const wrap = await fixture<HTMLDivElement>(`<div></div>`);
    const scope = document.createElement("lustrous-prose-direction-scope") as LustrousProseDirectionScope;
    scope.setAttribute("defer-hydration", "");
    scope.innerHTML = "<div>Hi</div>";
    wrap.append(scope);
    expect(scope.hasUpdated).toBe(false);
    scope.removeAttribute("defer-hydration");
    await scope.updateComplete;
    expect(scope.hasUpdated).toBe(true);
  });

  it("propagates nested scope word-count deltas in linear O(D) syncDirection calls with sibling content", async () => {
    const depth = 8;
    const host = await fixture<HTMLDivElement>(`<div></div>`);

    let container: HTMLElement = host;
    const scopes: LustrousProseDirectionScope[] = [];
    for (let i = 0; i < depth; i += 1) {
      const scope = document.createElement("lustrous-prose-direction-scope") as LustrousProseDirectionScope;
      const box = document.createElement("div");
      const sibling = document.createElement("lustrous-prose-text") as LustrousProseText;
      sibling.textContent = "שלום עולם בעברית מלאה";
      box.append(sibling);
      scope.append(box);
      container.append(scope);
      scopes.push(scope);
      container = box;
    }

    const syncSpy = vi.spyOn(
      LustrousProseDirectionScope.prototype as unknown as { syncDirection: () => void },
      "syncDirection",
    );

    try {
      const leaves: LustrousProseText[] = [];
      for (let i = 0; i < 50; i += 1) {
        const leaf = document.createElement("lustrous-prose-text") as LustrousProseText;
        leaf.textContent = "עוד הודעה בעברית לבדיקה";
        container.append(leaf);
        leaves.push(leaf);
      }

      // 50 mounts at depth 8 must trigger exactly 50 * 8 = 400 syncDirection() calls (linear O(D)).
      expect(syncSpy.mock.calls.length).toBeLessThanOrEqual(50 * depth);
      expect(syncSpy.mock.calls.length).toBe(50 * depth);

      // Removing a single leaf also propagates in at most D syncDirection() calls.
      syncSpy.mockClear();
      leaves[0]!.remove();
      expect(syncSpy.mock.calls.length).toBeLessThanOrEqual(depth);
      expect(scopes[0]!.effectiveDir).toBe("rtl");
    } finally {
      syncSpy.mockRestore();
    }
  });

  it("subtracts exact totals without double-counting when moving or disconnecting a child scope with nonzero totals", async () => {
    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <lustrous-prose-direction-scope id="parent-a">
          <div id="box-a">
            <lustrous-prose-text block>English baseline item</lustrous-prose-text>
            <lustrous-prose-direction-scope id="child-scope">
              <div id="child-box">
                <lustrous-prose-text block>פריט בעברית מלאה עם הרבה מילים בעברית כדי להפוך כיוון</lustrous-prose-text>
              </div>
            </lustrous-prose-direction-scope>
          </div>
        </lustrous-prose-direction-scope>
        <lustrous-prose-direction-scope id="parent-b">
          <div id="box-b">
            <lustrous-prose-text block>Another English item</lustrous-prose-text>
          </div>
        </lustrous-prose-direction-scope>
      </div>
    `);

    const boxA = wrap.querySelector<HTMLElement>("#box-a")!;
    const boxB = wrap.querySelector<HTMLElement>("#box-b")!;
    const childScope = wrap.querySelector<LustrousProseDirectionScope>("#child-scope")!;

    expect(boxA.getAttribute("dir")).toBe("rtl");
    expect(boxB.getAttribute("dir")).toBe("ltr");

    // Move childScope from parent-a to parent-b synchronously.
    boxB.append(childScope);
    expect(boxA.getAttribute("dir")).toBe("ltr");
    expect(boxB.getAttribute("dir")).toBe("rtl");

    // Remove childScope completely; parent-b must return to ltr synchronously.
    childScope.remove();
    expect(boxA.getAttribute("dir")).toBe("ltr");
    expect(boxB.getAttribute("dir")).toBe("ltr");
  });

  it("reconnects only descendants whose resolved parentScope changes when an outer scope connects", async () => {
    const wrap = await fixture<HTMLDivElement>(`<div></div>`);
    const outer = document.createElement("lustrous-prose-direction-scope") as LustrousProseDirectionScope;
    const outerBox = document.createElement("div");
    // Temporarily block parent scope resolution so inner connects with parentScope === null
    // while leaf connects with parentScope === inner.
    outerBox.setAttribute("data-lustrous-prose-direction-reset", "");
    outer.append(outerBox);
    wrap.append(outer);

    const inner = document.createElement("lustrous-prose-direction-scope") as LustrousProseDirectionScope;
    const innerBox = document.createElement("div");
    const leaf = document.createElement("lustrous-prose-text") as LustrousProseText;
    leaf.textContent = "שלום עולם בעברית";
    innerBox.append(leaf);
    inner.append(innerBox);
    outerBox.append(inner);

    await inner.updateComplete;
    await leaf.updateComplete;
    expect(outerBox.getAttribute("dir")).toBe("ltr");

    const innerReconnectSpy = vi.spyOn(inner, "reconnectScope");
    const leafReconnectSpy = vi.spyOn(leaf, "reconnectScope");

    // Removing the reset boundary simulates outer upgrading after inner + leaf already connected:
    // inner's parentScope changes (null -> outer), while leaf's parentScope stays inner.
    outerBox.removeAttribute("data-lustrous-prose-direction-reset");
    outer.connectedCallback();

    expect(innerReconnectSpy).toHaveBeenCalledTimes(1);
    expect(leafReconnectSpy).toHaveBeenCalledTimes(0);
    expect(outerBox.getAttribute("dir")).toBe("rtl");

    // A subsequent connectedCallback skips both since neither parentScope changes.
    innerReconnectSpy.mockClear();
    leafReconnectSpy.mockClear();
    outer.connectedCallback();

    expect(innerReconnectSpy).toHaveBeenCalledTimes(0);
    expect(leafReconnectSpy).toHaveBeenCalledTimes(0);
  });

  it("caches countProseWords() per text value on mount, skips it on unrelated property updates, and reuses it with language", async () => {
    const countSpy = vi.mocked(bidi.countProseWords);
    countSpy.mockClear();

    const wrap = await fixture<HTMLDivElement>(`<div></div>`);
    const prose = document.createElement("lustrous-prose-text") as LustrousProseText;
    prose.setAttribute("block", "");
    prose.textContent = "PostgreSQL הוא בסיס נתונים מעולה לצוותים בענן.";
    wrap.append(prose);
    await prose.updateComplete;

    expect(prose.getAttribute("dir")).toBe("rtl");
    expect(countSpy).toHaveBeenCalledTimes(1);

    // Unrelated property updates and language/fallback changes must not re-run countProseWords().
    countSpy.mockClear();
    prose.variant = "body-small";
    prose.muted = true;
    prose.tone = "primary";
    prose.language = "he";
    prose.fallbackDir = "ltr";
    await prose.updateComplete;

    expect(prose.getAttribute("dir")).toBe("rtl");
    expect(countSpy).toHaveBeenCalledTimes(0);

    // Changing textContent invalidates the cache and runs countProseWords() exactly once.
    countSpy.mockClear();
    prose.textContent = "Pure English glossary entry";
    await new Promise((r) => setTimeout(r, 0));
    await prose.updateComplete;

    expect(prose.getAttribute("dir")).toBe("ltr");
    expect(countSpy).toHaveBeenCalledTimes(1);
  });

  it("scans long alternating hyphen and prefix symbol runs in linear O(N) time", () => {
    const payload = "שלום עולם a " + "-@".repeat(16000);
    const t0 = performance.now();
    const ranges = findTechnicalLtrRanges(payload);
    const elapsedMs = performance.now() - t0;
    expect(ranges).toEqual([]);
    expect(elapsedMs).toBeLessThan(200);

    // Legitimate hyphen-separated technical prefix tokens remain isolated.
    const valid = "שלום foo-@bar --amend ${HOME} בעברית";
    const validRanges = findTechnicalLtrRanges(valid).map((r) => valid.slice(r.start, r.end));
    expect(validRanges).toEqual(["@bar --amend ${HOME}"]);
  });

  it("matches single-shot BiDi isolation and direction parity when streaming RTL chunks incrementally", async () => {
    const chunks = [
      "פיתוח ",
      "ב-C++ ",
      "ושימוש ",
      "ב-foo() ",
      "עם /usr/local/bin ",
      "וגם <Outlet /> ",
      "ומשתנה $HOME ",
      "במערכות ",
      "מבוזרות.\n",
      "שורה שניה עם --amend ",
      "ו-PostgreSQL 17 ",
      "בענן.",
    ];
    const fullText = chunks.join("");

    const wrap = await fixture<HTMLDivElement>(`
      <div>
        <lustrous-prose-direction-scope id="stream-scope">
          <div id="stream-box">
            <lustrous-prose-text id="streamed" block></lustrous-prose-text>
          </div>
        </lustrous-prose-direction-scope>
        <lustrous-prose-direction-scope id="shot-scope">
          <div id="shot-box">
            <lustrous-prose-text id="oneshot" block></lustrous-prose-text>
          </div>
        </lustrous-prose-direction-scope>
      </div>
    `);
    const streamed = wrap.querySelector<LustrousProseText>("#streamed")!;
    const oneshot = wrap.querySelector<LustrousProseText>("#oneshot")!;
    oneshot.textContent = fullText;
    const streamBox = wrap.querySelector<HTMLElement>("#stream-box")!;
    const shotBox = wrap.querySelector<HTMLElement>("#shot-box")!;
    await Promise.resolve();
    await Promise.all([streamed.updateComplete, oneshot.updateComplete]);

    const countSpy = vi.mocked(bidi.countProseWords);
    countSpy.mockClear();

    const textNode = document.createTextNode("");
    streamed.append(textNode);
    for (const chunk of chunks) {
      textNode.data += chunk;
      await Promise.resolve();
      await streamed.updateComplete;
    }

    const totalScannedChars = countSpy.mock.calls.reduce((sum, [arg]) => sum + arg.length, 0);
    // Incremental scanning stays near O(L) instead of O(M * L)
    expect(totalScannedChars).toBeLessThan(fullText.length * 3);

    expect(streamed.getAttribute("dir")).toBe(oneshot.getAttribute("dir"));
    expect(streamBox.getAttribute("dir")).toBe(shotBox.getAttribute("dir"));

    const streamedBdis = [...streamed.shadowRoot!.querySelectorAll("bdi")].map((b) => b.textContent);
    const oneshotBdis = [...oneshot.shadowRoot!.querySelectorAll("bdi")].map((b) => b.textContent);
    expect(streamedBdis).toEqual(oneshotBdis);
    expect(streamedBdis.length).toBeGreaterThan(0);

    // Mid-string edit resets incremental state cleanly and updates direction
    textNode.data = "Completely replaced with plain English prose.";
    await Promise.resolve();
    await streamed.updateComplete;
    expect(streamed.getAttribute("dir")).toBe("ltr");
    expect(streamBox.getAttribute("dir")).toBe("ltr");
  });
});
