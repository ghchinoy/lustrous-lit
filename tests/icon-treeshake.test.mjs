import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

async function bundleEntry(code) {
  const dir = mkdtempSync(join(tmpdir(), "lustrous-treeshake-"));
  try {
    const entry = join(dir, "entry.js");
    writeFileSync(entry, code);
    const res = await build({
      configFile: false,
      mode: "production",
      logLevel: "silent",
      resolve: {
        conditions: ["browser", "module", "import", "default"],
      },
      build: {
        write: false,
        minify: false,
        rollupOptions: { input: entry },
      },
    });
    const out = Array.isArray(res) ? res[0] : res;
    const chunk = out.output.find((o) => o.type === "chunk");
    const iconBytes = Object.entries(chunk.modules)
      .filter(([id]) => id.includes("/dist/icons/") || id.includes("/dist/components/lustrous-icon/"))
      .reduce((sum, [, mod]) => sum + mod.renderedLength, 0);
    return {
      code: chunk.code,
      bytes: Buffer.byteLength(chunk.code, "utf8"),
      iconBytes,
      modules: Object.keys(chunk.modules),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("icon subpath tree-shaking regression", () => {
  it("excludes unrelated core icons when importing lustrous-chevron-icon", async () => {
    const entryPath = resolve(ROOT, "dist/components/lustrous-chevron-icon/lustrous-chevron-icon.js");
    const result = await bundleEntry(`import ${JSON.stringify(entryPath)};\n`);

    expect(result.modules.some((m) => m.endsWith("/dist/icons/chevronDown.js"))).toBe(true);
    expect(result.modules.some((m) => m.endsWith("/dist/icons/runtime.js"))).toBe(true);
    expect(result.modules.some((m) => m.endsWith("/dist/icons/all.js"))).toBe(false);
    expect(result.modules.some((m) => m.endsWith("/dist/components/lustrous-icon/lustrous-icon.js"))).toBe(false);

    // Ensure unrelated core icons are not pulled into the bundle
    for (const unrelated of ["trophy", "ramenDining", "sportsSoccer", "accountBalance", "bookmarkSpark"]) {
      expect(result.modules.some((m) => m.endsWith(`/dist/icons/${unrelated}.js`)), unrelated).toBe(false);
    }

    // Raw unminified bundle and icon contribution should stay tiny (baseline was ~116.7 KiB total / ~62.2 KiB icon)
    expect(result.iconBytes).toBeLessThan(6 * 1024);
    expect(result.bytes).toBeLessThan(65 * 1024);
  });

  it("excludes the 303-icon catalog from lustrous-spinner, lustrous-badge, and lustrous-button", async () => {
    const cases = [
      { name: "lustrous-spinner", expectedIcons: ["progressActivity"] },
      { name: "lustrous-badge", expectedIcons: [] },
      { name: "lustrous-button", expectedIcons: ["chevronDown"] },
    ];

    for (const { name, expectedIcons } of cases) {
      const entryPath = resolve(ROOT, `dist/components/${name}/${name}.js`);
      const result = await bundleEntry(`import ${JSON.stringify(entryPath)};\n`);

      expect(result.modules.some((m) => m.endsWith("/dist/icons/all.js")), name).toBe(false);
      expect(result.modules.some((m) => m.endsWith("/dist/components/lustrous-icon/lustrous-icon.js")), name).toBe(false);
      for (const icon of expectedIcons) {
        expect(result.modules.some((m) => m.endsWith(`/dist/icons/${icon}.js`)), `${name}:${icon}`).toBe(true);
      }
      const iconModules = result.modules.filter((m) => /\/dist\/icons\/[^/]+\.js$/.test(m) && !m.endsWith("/runtime.js"));
      expect(iconModules.length, `${name} icon modules`).toBe(expectedIcons.length);
    }
  });

  it("registers required built-in icons across composite subpath components without pulling in icons/all", async () => {
    expect(
      existsSync(resolve(ROOT, "dist/icons/runtime.js")),
      "dist/ is missing — run 'pnpm build' before running icon tree-shake tests",
    ).toBe(true);

    const cases = [
      { name: "lustrous-banner", required: ["close"] },
      { name: "lustrous-code-block", required: ["copy", "check"] },
      { name: "lustrous-dialog", required: ["close"] },
      { name: "lustrous-elicitation", required: ["arrowForward"] },
      { name: "lustrous-icon-button", required: ["bolt"] },
      { name: "lustrous-photo-lightbox", required: ["arrowBack", "chevronLeft", "chevronRight", "hideImage"] },
      { name: "lustrous-popover", required: ["close"] },
      { name: "lustrous-search-bar", required: ["search", "close"] },
      { name: "lustrous-sidebar", required: ["arrowBack", "bolt", "close", "flag", "menu", "moreVert", "pin", "sideNav"] },
      { name: "lustrous-snackbar", required: ["checkCircle", "close", "error", "warning"] },
    ];

    for (const { name, required } of cases) {
      const entryPath = resolve(ROOT, `dist/components/${name}/${name}.js`);
      const result = await bundleEntry(`import ${JSON.stringify(entryPath)};\n`);
      expect(result.modules.some((m) => m.endsWith("/dist/icons/all.js")), name).toBe(false);
      for (const icon of required) {
        expect(result.modules.some((m) => m.endsWith(`/dist/icons/${icon}.js`)), `${name}:${icon}`).toBe(true);
      }
    }
  });

  it("tree-shakes unused icons when importing selectively from dist/icons/index.js", async () => {
    const barrelPath = resolve(ROOT, "dist/icons/index.js");
    const result = await bundleEntry(
      `import { registerLustrousIcons, search, star } from ${JSON.stringify(barrelPath)};\nregisterLustrousIcons({ search, star });\n`,
    );

    expect(result.modules.some((m) => m.endsWith("/dist/icons/search.js"))).toBe(true);
    expect(result.modules.some((m) => m.endsWith("/dist/icons/star.js"))).toBe(true);
    for (const unrelated of ["trophy", "ramenDining", "sportsSoccer", "accountBalance", "chevronDown"]) {
      expect(result.modules.some((m) => m.endsWith(`/dist/icons/${unrelated}.js`)), unrelated).toBe(false);
    }
  });

  it("excludes unused transitive popover and prose-text/bidi modules from subpath bundles", async () => {
    const splitPath = resolve(ROOT, "dist/components/lustrous-split-button/lustrous-split-button.js");
    const splitRes = await bundleEntry(`import ${JSON.stringify(splitPath)};\n`);
    expect(splitRes.modules.some((m) => m.endsWith("/dist/components/lustrous-popover/lustrous-popover.js"))).toBe(false);

    const modalPath = resolve(ROOT, "dist/components/lustrous-modal/lustrous-modal.js");
    const modalRes = await bundleEntry(`import ${JSON.stringify(modalPath)};\n`);
    expect(modalRes.modules.some((m) => m.endsWith("/dist/components/lustrous-prose-text/lustrous-prose-text.js"))).toBe(false);
    expect(modalRes.modules.some((m) => m.endsWith("/dist/internal/bidi.js"))).toBe(false);
    expect(modalRes.modules.some((m) => m.endsWith("/dist/internal/prose-scope.js"))).toBe(true);
    expect(modalRes.modules.some((m) => m.endsWith("/dist/theme/shortcuts.js"))).toBe(false);
    expect(modalRes.modules.some((m) => m.endsWith("/dist/internal/shortcut-scope.js"))).toBe(true);

    for (const overlay of [
      "lustrous-tooltip",
      "lustrous-select",
      "lustrous-side-panel",
      "lustrous-popover",
      "lustrous-menu",
    ]) {
      const overlayPath = resolve(ROOT, `dist/components/${overlay}/${overlay}.js`);
      const overlayRes = await bundleEntry(`import ${JSON.stringify(overlayPath)};\n`);
      expect(overlayRes.modules.some((m) => m.endsWith("/dist/theme/shortcuts.js")), overlay).toBe(false);
      expect(overlayRes.modules.some((m) => m.endsWith("/dist/internal/shortcut-scope.js")), overlay).toBe(true);
    }
  });
});
