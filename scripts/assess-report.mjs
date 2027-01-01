#!/usr/bin/env node
/**
 * Self-contained manual assessment report generator (`pnpm assess:report`).
 *
 * Orchestrates all deterministic Lustrous self-assessment gates and emits a single
 * copy-pasteable Markdown scorecard covering:
 *   - Clean-room & strict CSP hygiene (`check-clean.mjs`)
 *   - DESIGN.md & Agent Plugin token-sync integrity (`sync-plugin.mjs --check`)
 *   - Color theory & contrast (WCAG 2.2 AA + APCA Lc)
 *   - Lit Web Component separation, coupling DAG & gzip budgets
 *   - Security, link/image hardening & CI supply-chain posture
 *   - Adversarial algorithmic complexity / ReDoS timing gate
 *   - Headless Chromium runtime perf, closed-overlay laziness, N-vs-4N scaling,
 *     320px reflow, WCAG 2.2 target size, and overlay teardown
 *
 * Usage:
 *   node scripts/assess-report.mjs [--out path/to/report.md]
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outIdx = process.argv.indexOf("--out");
const outPath = outIdx !== -1 ? process.argv[outIdx + 1] : null;

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
let gitSha = "unknown";
try {
  gitSha = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
} catch {}

function runNode(scriptRel, args = []) {
  const script = join(ROOT, scriptRel);
  try {
    const stdout = execFileSync(process.execPath, [script, ...args], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024,
    });
    return { ok: true, stdout, stderr: "" };
  } catch (err) {
    return {
      ok: false,
      stdout: String(err.stdout ?? ""),
      stderr: String(err.stderr ?? err.message ?? ""),
    };
  }
}

const clean = runNode("scripts/check-clean.mjs");
const plugin = runNode("scripts/sync-plugin.mjs", ["--check"]);
const sysRun = runNode("scripts/assess-system.mjs", ["--json"]);
const perfRun = runNode("scripts/assess-perf.mjs", ["--json"]);

const sys = sysRun.stdout.trim() ? JSON.parse(sysRun.stdout) : null;
const perf = perfRun.stdout.trim() ? JSON.parse(perfRun.stdout) : null;

const badge = (ok) => (ok ? "PASS" : "FAIL");
const dateStr = new Date().toISOString().slice(0, 10);
const overallPass = clean.ok && plugin.ok && sys?.status === "PASS" && perf?.status === "PASS";

const lines = [
  `# Lustrous Self-Assessment Report — \`v${pkg.version}\` (\`${gitSha}\`, ${dateStr})`,
  "",
  `**Overall Status:** **${badge(overallPass)}**`,
  "",
  "## 1. Static & Architectural Gates",
  "",
  "| Pillar | Status | Measured Result |",
  "| :--- | :---: | :--- |",
  `| Clean-Room & Strict CSP (\`style=\`) | **${badge(clean.ok)}** | ${clean.ok ? "0 inline `style=` attributes, 0 banned identifiers" : clean.stderr.trim().split("\n")[0]} |`,
  `| \`DESIGN.md\` & Plugin Catalog Sync | **${badge(plugin.ok)}** | ${plugin.ok ? "Frontmatter tokens & plugin artifacts synchronized" : plugin.stderr.trim().split("\n")[0]} |`,
];

if (sys) {
  lines.push(
    `| Color Contrast (WCAG 2.2 + APCA) | **${badge(sys.colors.pass)}** | ${sys.colors.passedPairs}/${sys.colors.totalPairs} pairs pass (min text \`${sys.colors.minTextWcag}:1\` / \`Lc ${sys.colors.minTextApcaLc}\`, min UI \`${sys.colors.minUiWcag}:1\`) |`,
    `| Lit Component Separation & Budgets | **${badge(sys.components.pass)}** | ${sys.components.count} components (${sys.components.leafCount} leaves / ${sys.components.leafRatio}%), median \`${sys.components.medianGzipKiB} KiB gz\`, p95 \`${sys.components.p95GzipKiB} KiB gz\`, max \`${sys.components.maxGzipKiB} KiB gz\`, depth \`${sys.components.maxDepDepth}\`, cycles \`${sys.components.cycles.length}\` |`,
    `| Security, Links & CI Supply Chain | **${badge(sys.security.pass)}** | ${sys.security.totalExternalUses} Actions SHA-pinned, ${sys.security.writableTopPerms.length} top-level write perms, ${sys.security.missingReferrerPolicy.length} missing \`referrerpolicy\`, ${sys.security.missingRelOnTarget.length} missing \`rel\`, ${sys.security.unsanitizedHref.length} unsanitized \`href\` |`,
    `| Adversarial Complexity / ReDoS | **${badge(sys.complexity.pass)}** | ${sys.complexity.cases.filter((c) => c.pass).length}/${sys.complexity.cases.length} pass (max \`${sys.complexity.maxMs} ms\`: ${sys.complexity.cases.map((c) => `${c.name} \`${c.ms} ms\``).join(", ")}) |`,
  );
} else {
  lines.push(`| Static System Assessment | **FAIL** | ${sysRun.stderr.trim().split("\n")[0]} |`);
}

lines.push(
  "",
  "## 2. Runtime Performance, Laziness, Reflow & Teardown (Chromium)",
  "",
  "| Check | Status | Measured | Budget |",
  "| :--- | :---: | :--- | :--- |",
);

if (perf) {
  for (const c of perf.checks) {
    lines.push(`| ${c.name} | **${badge(c.pass)}** | \`${c.value}\` | ${c.budget} |`);
  }
} else {
  lines.push(`| Runtime Performance Suite | **FAIL** | — | ${perfRun.stderr.trim().split("\n")[0]} |`);
}

const markdown = `${lines.join("\n")}\n`;
if (outPath) {
  writeFileSync(resolve(ROOT, outPath), markdown, "utf8");
  console.log(`Wrote self-assessment report to ${outPath} (Overall: ${badge(overallPass)})`);
} else {
  process.stdout.write(markdown);
}

process.exit(overallPass ? 0 : 1);
