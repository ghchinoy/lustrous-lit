#!/usr/bin/env node
/**
 * Lustrous Design System quantitative self-assessment suite (`pnpm assess`).
 *
 * Evaluates four measurable pillars directly against compiled build output (`dist/`),
 * component sources (`src/components/`), and CI workflows (`.github/workflows/`):
 *
 *   1. Color Theory & Perceptual Contrast (WCAG 2.2 AA + APCA Lc, light & dark)
 *   2. Lit Web Component Separation, Coupling DAG & Bundle Budgets
 *   3. Architecture & Encapsulation Hygiene (LustrousElement base, no barrel/all-icons leaks)
 *   4. Security & Supply-Chain Posture (SHA-pinned Actions, read-only top-level perms, img referrerpolicy)
 *
 * Usage:
 *   node scripts/assess-system.mjs [--json]
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const AS_JSON = process.argv.includes("--json");

// Hard ratchet budgets documented in docs/principles.md
const BUDGETS = {
  wcagTextMin: 4.5,
  wcagUiMin: 3.0,
  medianComponentGzipBytes: 3.5 * 1024,
  p95ComponentGzipBytes: 10.5 * 1024,
  maxComponentGzipBytes: 28.0 * 1024,
  maxComponentFanOut: 10,
  minLeafRatio: 0.4,
};

// ---------------------------------------------------------------------------
// 1. Color Theory & Contrast (WCAG 2.2 + APCA W3 0.0.98G-4g)
// ---------------------------------------------------------------------------

function parseHex(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function wcagContrast(hexA, hexB) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return null;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** APCA W3 (0.0.98G-4g) perceptual lightness contrast Lc (absolute value). */
function apcaLc(textHex, bgHex) {
  const txt = parseHex(textHex);
  const bg = parseHex(bgHex);
  if (!txt || !bg) return null;
  const toY = ([r, g, b]) =>
    0.2126729 * (r / 255) ** 2.4 +
    0.7151522 * (g / 255) ** 2.4 +
    0.072175 * (b / 255) ** 2.4;
  let Ytxt = toY(txt);
  let Ybg = toY(bg);
  if (Ytxt < 0.022) Ytxt += (0.022 - Ytxt) ** 1.414;
  if (Ybg < 0.022) Ybg += (0.022 - Ybg) ** 1.414;
  if (Math.abs(Ybg - Ytxt) < 0.0005) return 0;
  let sapc;
  if (Ybg > Ytxt) {
    sapc = (Ybg ** 0.56 - Ytxt ** 0.57) * 1.14;
    return sapc < 0.1 ? 0 : Math.abs((sapc - 0.027) * 100);
  }
  sapc = (Ybg ** 0.65 - Ytxt ** 0.62) * 1.14;
  return sapc > -0.1 ? 0 : Math.abs((sapc + 0.027) * 100);
}

const COLOR_PAIRS = [
  // Text pairs (WCAG AA >= 4.5:1)
  { fg: "on-background", bg: "background", type: "text" },
  { fg: "on-surface", bg: "surface", type: "text" },
  { fg: "on-surface-variant", bg: "surface", type: "text" },
  { fg: "on-surface", bg: "surface-container", type: "text" },
  { fg: "on-surface-variant", bg: "surface-container", type: "text" },
  { fg: "on-surface", bg: "surface-container-high", type: "text" },
  { fg: "on-primary", bg: "primary", type: "text" },
  { fg: "on-primary-container", bg: "primary-container", type: "text" },
  { fg: "on-accent", bg: "accent", type: "text" },
  { fg: "on-accent-container", bg: "accent-container", type: "text" },
  { fg: "on-tertiary", bg: "tertiary", type: "text" },
  { fg: "on-tertiary-container", bg: "tertiary-container", type: "text" },
  { fg: "on-positive", bg: "positive", type: "text" },
  { fg: "on-positive-container", bg: "positive-container", type: "text" },
  { fg: "on-warning", bg: "warning", type: "text" },
  { fg: "on-warning-container", bg: "warning-container", type: "text" },
  { fg: "on-error", bg: "error", type: "text" },
  { fg: "on-error-container", bg: "error-container", type: "text" },
  { fg: "on-category-cobalt", bg: "category-cobalt", type: "text" },
  { fg: "on-category-emerald", bg: "category-emerald", type: "text" },
  { fg: "on-category-amber", bg: "category-amber", type: "text" },
  { fg: "on-category-rose", bg: "category-rose", type: "text" },
  { fg: "on-category-violet", bg: "category-violet", type: "text" },
  { fg: "on-category-teal", bg: "category-teal", type: "text" },
  { fg: "code-primary-text", bg: "code-background", type: "text" },
  // UI boundary & selection pairs (WCAG AA non-text >= 3.0:1)
  { fg: "outline", bg: "surface", type: "ui" },
  { fg: "primary", bg: "surface", type: "ui" },
  { fg: "primary", bg: "surface-container", type: "ui" },
  { fg: "accent", bg: "surface", type: "ui" },
];

async function assessColors() {
  const themeDist = join(ROOT, "dist/theme/index.js");
  if (!existsSync(themeDist)) {
    throw new Error("Missing dist/theme/index.js — run `pnpm build` before `pnpm assess`.");
  }
  const { lightColors, darkColors } = await import(themeDist);
  const palettes = {
    light: lightColors,
    dark: { ...lightColors, ...darkColors },
  };

  const results = [];
  const failures = [];
  let minTextRatio = Infinity;
  let minUiRatio = Infinity;
  let minTextLc = Infinity;

  for (const [mode, tokens] of Object.entries(palettes)) {
    for (const pair of COLOR_PAIRS) {
      const fgHex = tokens[pair.fg];
      const bgHex = tokens[pair.bg];
      const ratio = wcagContrast(fgHex, bgHex);
      const lc = apcaLc(fgHex, bgHex);
      const threshold = pair.type === "text" ? BUDGETS.wcagTextMin : BUDGETS.wcagUiMin;
      const pass = ratio !== null && ratio >= threshold;
      if (pair.type === "text") {
        if (ratio !== null && ratio < minTextRatio) minTextRatio = ratio;
        if (lc !== null && lc < minTextLc) minTextLc = lc;
      } else if (ratio !== null && ratio < minUiRatio) {
        minUiRatio = ratio;
      }
      const entry = {
        mode,
        pair: `${pair.fg} on ${pair.bg}`,
        type: pair.type,
        fg: fgHex,
        bg: bgHex,
        wcag: ratio !== null ? Number(ratio.toFixed(2)) : null,
        apcaLc: lc !== null ? Number(lc.toFixed(1)) : null,
        threshold,
        pass,
      };
      results.push(entry);
      if (!pass) failures.push(entry);
    }
  }

  return {
    totalPairs: results.length,
    passedPairs: results.length - failures.length,
    minTextWcag: Number(minTextRatio.toFixed(2)),
    minUiWcag: Number(minUiRatio.toFixed(2)),
    minTextApcaLc: Number(minTextLc.toFixed(1)),
    failures,
    pass: failures.length === 0,
  };
}

// ---------------------------------------------------------------------------
// 2. Lit Component Separation, Coupling DAG & Bundle Budgets
// ---------------------------------------------------------------------------

function detectCycles(graph) {
  const visited = new Set();
  const stack = new Set();
  const cycles = [];

  function dfs(node, path) {
    visited.add(node);
    stack.add(node);
    for (const dep of graph.get(node) ?? []) {
      if (!graph.has(dep)) continue;
      if (!visited.has(dep)) {
        dfs(dep, [...path, dep]);
      } else if (stack.has(dep)) {
        cycles.push([...path.slice(path.indexOf(dep)), dep]);
      }
    }
    stack.delete(node);
  }

  for (const node of graph.keys()) {
    if (!visited.has(node)) dfs(node, [node]);
  }
  return cycles;
}

function maxGraphDepth(graph) {
  const memo = new Map();
  function depth(node, seen = new Set()) {
    if (memo.has(node)) return memo.get(node);
    if (seen.has(node)) return 0;
    seen.add(node);
    let best = 0;
    for (const dep of graph.get(node) ?? []) {
      if (graph.has(dep)) best = Math.max(best, 1 + depth(dep, seen));
    }
    seen.delete(node);
    memo.set(node, best);
    return best;
  }
  let max = 0;
  for (const node of graph.keys()) max = Math.max(max, depth(node));
  return max;
}

function assessComponents() {
  const distDir = join(ROOT, "dist/components");
  const srcDir = join(ROOT, "src/components");
  const entries = readdirSync(distDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const components = [];
  const graph = new Map();
  const fanIn = new Map();
  const allIconsLeaks = [];
  const barrelLeaks = [];
  const nonLustrousBase = [];

  for (const dir of entries) {
    const jsPath = join(distDir, dir, `${dir}.js`);
    if (!existsSync(jsPath)) continue; // shared helper folders like lustrous-lightbox
    const code = readFileSync(jsPath, "utf8");
    const rawBytes = Buffer.byteLength(code, "utf8");
    const gzipBytes = gzipSync(code, { level: 9 }).length;

    const deps = new Set();
    for (const m of code.matchAll(/from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|import\s+["']([^"']+)["']/g)) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (!spec) continue;
      if (spec.includes("/icons/all")) allIconsLeaks.push(`${dir} -> ${spec}`);
      if (/^\.\.\/\.\.\/index(?:\.js)?$/.test(spec)) barrelLeaks.push(`${dir} -> ${spec}`);
      const compMatch = /^\.\.\/(lustrous-[a-z0-9-]+)\//.exec(spec);
      if (compMatch && compMatch[1] !== dir && compMatch[1] !== "lustrous-lightbox") {
        deps.add(compMatch[1]);
      }
    }

    graph.set(dir, [...deps]);
    for (const d of deps) fanIn.set(d, (fanIn.get(d) ?? 0) + 1);

    const srcTs = join(srcDir, dir, `${dir}.ts`);
    if (existsSync(srcTs)) {
      const src = readFileSync(srcTs, "utf8");
      if (/extends\s+LitElement\b/.test(src)) {
        nonLustrousBase.push(dir);
      }
    }

    components.push({
      name: dir,
      rawBytes,
      gzipBytes,
      directComponentDeps: [...deps].sort(),
      fanOut: deps.size,
    });
  }

  const cycles = detectCycles(graph);
  const maxDepth = maxGraphDepth(graph);
  const sortedGzip = components.map((c) => c.gzipBytes).sort((a, b) => a - b);
  const medianGzip = sortedGzip[Math.floor(sortedGzip.length / 2)] ?? 0;
  const p95Gzip = sortedGzip[Math.min(sortedGzip.length - 1, Math.floor(sortedGzip.length * 0.95))] ?? 0;
  const totalRaw = components.reduce((s, c) => s + c.rawBytes, 0);
  const totalGzip = components.reduce((s, c) => s + c.gzipBytes, 0);
  const largest = [...components].sort((a, b) => b.gzipBytes - a.gzipBytes).slice(0, 5);
  const highestFanOut = [...components].sort((a, b) => b.fanOut - a.fanOut).slice(0, 5);
  const leafCount = components.filter((c) => c.fanOut === 0).length;
  const leafRatio = components.length > 0 ? leafCount / components.length : 0;

  const violations = [];
  if (cycles.length > 0) violations.push(`Circular component imports detected: ${cycles.map((c) => c.join(" -> ")).join("; ")}`);
  if (allIconsLeaks.length > 0) violations.push(`Components importing icons/all: ${allIconsLeaks.join(", ")}`);
  if (barrelLeaks.length > 0) violations.push(`Components importing root barrel: ${barrelLeaks.join(", ")}`);
  if (nonLustrousBase.length > 0) violations.push(`Components extending raw LitElement: ${nonLustrousBase.join(", ")}`);
  if (medianGzip > BUDGETS.medianComponentGzipBytes) {
    violations.push(`Median component gzip ${(medianGzip / 1024).toFixed(2)} KiB exceeds ${(BUDGETS.medianComponentGzipBytes / 1024).toFixed(1)} KiB budget`);
  }
  const overMax = components.filter((c) => c.gzipBytes > BUDGETS.maxComponentGzipBytes);
  if (overMax.length > 0) {
    violations.push(
      `Components over ${(BUDGETS.maxComponentGzipBytes / 1024).toFixed(1)} KiB gzip: ${overMax
        .map((c) => `${c.name} (${(c.gzipBytes / 1024).toFixed(2)} KiB)`)
        .join(", ")}`,
    );
  }
  const overFanOut = components.filter((c) => c.fanOut > BUDGETS.maxComponentFanOut);
  if (overFanOut.length > 0) {
    violations.push(
      `Components exceeding max fan-out (${BUDGETS.maxComponentFanOut}): ${overFanOut
        .map((c) => `${c.name} (${c.fanOut})`)
        .join(", ")}`,
    );
  }
  if (leafRatio < BUDGETS.minLeafRatio) {
    violations.push(`Leaf component ratio ${(leafRatio * 100).toFixed(1)}% is below ${(BUDGETS.minLeafRatio * 100).toFixed(0)}% target`);
  }

  return {
    count: components.length,
    leafCount,
    leafRatio: Number((leafRatio * 100).toFixed(1)),
    totalRawKiB: Number((totalRaw / 1024).toFixed(1)),
    totalGzipKiB: Number((totalGzip / 1024).toFixed(1)),
    medianGzipKiB: Number((medianGzip / 1024).toFixed(2)),
    p95GzipKiB: Number((p95Gzip / 1024).toFixed(2)),
    maxGzipKiB: Number(((largest[0]?.gzipBytes ?? 0) / 1024).toFixed(2)),
    maxDepDepth: maxDepth,
    cycles,
    allIconsLeaks,
    barrelLeaks,
    nonLustrousBase,
    largest: largest.map((c) => ({ name: c.name, gzipKiB: Number((c.gzipBytes / 1024).toFixed(2)), rawKiB: Number((c.rawBytes / 1024).toFixed(1)) })),
    highestFanOut: highestFanOut.map((c) => ({ name: c.name, fanOut: c.fanOut, deps: c.directComponentDeps })),
    violations,
    pass: violations.length === 0,
  };
}

// ---------------------------------------------------------------------------
// 3. Security & Workflow Supply-Chain Self-Check
// ---------------------------------------------------------------------------

function walkTs(dir, acc = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) walkTs(p, acc);
    else if (ent.name.endsWith(".ts") && !ent.name.endsWith(".test.ts") && !ent.name.endsWith(".stories.ts")) {
      acc.push(p);
    }
  }
  return acc;
}

function assessSecurity() {
  const wfDir = join(ROOT, ".github/workflows");
  const unpinnedActions = [];
  const writableTopPerms = [];
  let totalExternalUses = 0;

  if (existsSync(wfDir)) {
    for (const file of readdirSync(wfDir).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"))) {
      const content = readFileSync(join(wfDir, file), "utf8");
      const lines = content.split("\n");
      let inTopPerms = false;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/^permissions:\s*$/.test(line)) {
          inTopPerms = true;
          continue;
        }
        if (inTopPerms) {
          if (/^\S/.test(line)) {
            inTopPerms = false;
          } else if (/:\s*write\b/.test(line)) {
            writableTopPerms.push(`${file}:${i + 1} (${line.trim()})`);
          }
        }
        const usesMatch = /^\s*-?\s*uses:\s*([^\s#]+)/.exec(line);
        if (usesMatch && !usesMatch[1].startsWith("./")) {
          totalExternalUses++;
          if (!/@[0-9a-f]{40}$/i.test(usesMatch[1])) {
            unpinnedActions.push(`${file}:${i + 1} (${usesMatch[1]})`);
          }
        }
      }
    }
  }

  const missingReferrerPolicy = [];
  for (const file of walkTs(join(ROOT, "src/components"))) {
    const raw = readFileSync(file, "utf8");
    const stripped = raw
      .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    for (const m of stripped.matchAll(/<img\b/g)) {
      let braceDepth = 0;
      let quote = null;
      let end = -1;
      for (let j = m.index + 4; j < stripped.length; j++) {
        const ch = stripped[j];
        if (quote) {
          if (ch === "\\") { j++; continue; }
          if (ch === quote) quote = null;
          continue;
        }
        if (ch === "'" || ch === '"' || ch === "`") { quote = ch; continue; }
        if (ch === "{" && stripped[j - 1] === "$") { braceDepth++; continue; }
        if (braceDepth > 0) {
          if (ch === "{") braceDepth++;
          else if (ch === "}") braceDepth--;
          continue;
        }
        if (ch === ">") { end = j; break; }
      }
      if (end > m.index) {
        const attrs = stripped.slice(m.index + 4, end);
        if (!/\breferrerpolicy\s*=/i.test(attrs)) {
          missingReferrerPolicy.push(relative(ROOT, file));
        }
      }
    }
  }

  const violations = [];
  if (unpinnedActions.length > 0) violations.push(`Unpinned GitHub Actions: ${unpinnedActions.join(", ")}`);
  if (writableTopPerms.length > 0) violations.push(`Top-level write permissions in workflows: ${writableTopPerms.join(", ")}`);
  if (missingReferrerPolicy.length > 0) violations.push(`<img> missing referrerpolicy: ${missingReferrerPolicy.join(", ")}`);

  return {
    totalExternalUses,
    unpinnedActions,
    writableTopPerms,
    missingReferrerPolicy,
    violations,
    pass: violations.length === 0,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const colors = await assessColors();
const components = assessComponents();
const security = assessSecurity();

const allPassed = colors.pass && components.pass && security.pass;
const report = {
  status: allPassed ? "PASS" : "FAIL",
  budgets: BUDGETS,
  colors,
  components,
  security,
};

if (AS_JSON) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const icon = (ok) => (ok ? "PASS" : "FAIL");
  console.log("Lustrous Design System Self-Assessment Scorecard");
  console.log("================================================");
  console.log(
    `[${icon(colors.pass)}] 1. Color Contrast (WCAG 2.2 + APCA): ${colors.passedPairs}/${colors.totalPairs} pairs pass ` +
      `(min text ${colors.minTextWcag}:1 / Lc ${colors.minTextApcaLc}, min UI ${colors.minUiWcag}:1)`,
  );
  if (!colors.pass) {
    for (const f of colors.failures) {
      console.log(`       - ${f.mode}: ${f.pair} (${f.fg} on ${f.bg}) = ${f.wcag}:1 < ${f.threshold}:1`);
    }
  }

  console.log(
    `[${icon(components.pass)}] 2. Lit Component Separation & Budgets: ${components.count} components ` +
      `(${components.leafCount} leaves / ${components.leafRatio}%), median ${components.medianGzipKiB} KiB gz, ` +
      `p95 ${components.p95GzipKiB} KiB gz, max ${components.maxGzipKiB} KiB gz, total ${components.totalGzipKiB} KiB gz, ` +
      `max depth ${components.maxDepDepth}, cycles ${components.cycles.length}`,
  );
  console.log(
    `       Largest (gz): ${components.largest.map((c) => `${c.name} ${c.gzipKiB} KiB`).join(" | ")}`,
  );
  console.log(
    `       Highest fan-out: ${components.highestFanOut.map((c) => `${c.name} (${c.fanOut})`).join(" | ")}`,
  );
  for (const v of components.violations) console.log(`       - VIOLATION: ${v}`);

  console.log(
    `[${icon(security.pass)}] 3. Security & Supply-Chain Hygiene: ${security.totalExternalUses} Actions SHA-pinned, ` +
      `${security.writableTopPerms.length} top-level write perms, ${security.missingReferrerPolicy.length} <img> missing referrerpolicy`,
  );
  for (const v of security.violations) console.log(`       - VIOLATION: ${v}`);

  console.log(`\nOverall: ${report.status}`);
}

process.exit(allPassed ? 0 : 1);
