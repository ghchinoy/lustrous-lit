import { describe, expect, it } from "vitest";
import { minifyLitTemplates } from "../scripts/minify-lit-templates.mjs";

describe("minify-lit-templates", () => {
  it("minifies Lit css templates while preserving quoted strings, calc() spacing, and descendant pseudo-classes", () => {
    const src = `
import { css } from "lit";
export const styles = css\`
  /* Button chrome */
  .card :hover {
    content: "  keep   spaces  ";
    width: calc(100% - 4px);
    padding: 8px 12px;
  }
  .row ::part(label) {
    color: var(--lustrous-color-on-surface);
  }
\`;
`;
    const { code, stats } = minifyLitTemplates(src, "sample.js");
    expect(stats.cssCount).toBe(1);
    expect(stats.changed).toBe(true);
    expect(code).not.toContain("Button chrome");
    expect(code).toContain('content:"  keep   spaces  "');
    expect(code).toContain("calc(100% - 4px)");
    expect(code).toContain(".card :hover{");
    expect(code).toContain(".row ::part(label){");
  });

  it("minifies Lit html/svg templates, skips whitespace-sensitive tags, and ignores non-Lit tags", () => {
    const src = `
import { html, svg } from "lit";
const custom = (s) => s;
export const a = html\`
  <!-- author comment -->
  <div
    class="box"
    ?disabled=\${true}
  >
    <span>Hello</span>
    <span>World</span>
  </div>
\`;
export const b = html\`<pre><code>  keep\n  indent  </code></pre>\`;
export const c = html\`<textarea>\n  keep\n</textarea>\`;
export const d = svg\`
  <svg viewBox="0 0 16 16">
    <path d="M0 0" />
  </svg>
\`;
export const e = custom\`
  keep   non-lit   template
\`;
`;
    const { code, stats } = minifyLitTemplates(src, "sample.js");
    expect(stats.htmlCount).toBe(1);
    expect(stats.svgCount).toBe(1);
    expect(stats.skippedCount).toBe(2);
    expect(code).not.toContain("author comment");
    expect(code).toContain('<div class="box" ?disabled=${true}>');
    expect(code).toContain("<span>Hello</span> <span>World</span>");
    expect(code).toContain("<pre><code>  keep\n  indent  </code></pre>");
    expect(code).toContain("<textarea>\n  keep\n</textarea>");
    expect(code).toContain("keep   non-lit   template");
  });

  it("composes existing .js.map source maps when templates shrink across lines", () => {
    const src = `import { css } from "lit";
export const s = css\`
  .a {
    color: red;
  }
\`;
export function marker() { return 42; }
`;
    const existingMap = {
      version: 3,
      file: "sample.js",
      sources: ["../src/sample.ts"],
      names: [],
      mappings: "AAAA;AACA;;;;;AAMA",
    };
    const { code, map, stats } = minifyLitTemplates(src, "sample.js", existingMap);
    expect(stats.changed).toBe(true);
    expect(map?.mappings).toBeTypeOf("string");
    const newLineIndex = code.split("\n").findIndex((l) => l.includes("export function marker"));
    expect(newLineIndex).toBeGreaterThanOrEqual(0);
    const mapLines = map.mappings.split(";");
    expect(mapLines[newLineIndex]?.length ?? 0).toBeGreaterThan(0);
  });

  it("hoists TypeScript inline __decorate helpers to a shared internal ESM import", () => {
    const src = `var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    return target;
};
import { html } from "lit";
export const tpl = html\`<div>\n  <span>Hi</span>\n</div>\`;
`;
    const { code, stats } = minifyLitTemplates(src, "comp.js", null, {
      decorateImportPath: "../../internal/ts-decorate.js",
    });
    expect(stats.decorateHoisted).toBe(true);
    expect(stats.changed).toBe(true);
    expect(code).toContain('import { __decorate } from "../../internal/ts-decorate.js";');
    expect(code).not.toContain("this && this.__decorate");
  });
});
