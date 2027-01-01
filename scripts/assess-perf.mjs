#!/usr/bin/env node
/**
 * Lustrous Design System runtime performance & teardown benchmark (`pnpm assess:perf`).
 *
 * Launches headless Chromium against a local static server serving compiled `dist/`
 * modules and verifies hard runtime budgets documented in `docs/principles.md`:
 *
 *   1. Primitive Batch Mount (50 buttons + 20 text-inputs + 10 badges) < 250 ms
 *   2. Form Batch Update (20 text-inputs + 10 auto-grow textareas)     < 120 ms
 *   3. Overlay Open/Close Cycle (<lustrous-modal>, <lustrous-popover>) < 100 ms each
 *   4. Clean Teardown (0 lingering scroll locks or inert siblings after disconnect)
 *
 * Usage:
 *   node scripts/assess-perf.mjs [--json]
 */

import { once } from "node:events";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const AS_JSON = process.argv.includes("--json");

const BUDGETS = {
  primitiveBatchMountMs: 250,
  formBatchUpdateMs: 120,
  modalCycleMs: 100,
  popoverCycleMs: 100,
};

const rootReq = createRequire(join(ROOT, "package.json"));
const litReq = createRequire(rootReq.resolve("lit"));
const pkgRoot = (name) => {
  let d = dirname((name === "lit" ? rootReq : litReq).resolve(name));
  while (!existsSync(join(d, "package.json")) || JSON.parse(readFileSync(join(d, "package.json"), "utf8")).name !== name) {
    d = dirname(d);
  }
  return d;
};

const PKGS = {
  lit: "index.js",
  "lit-html": "lit-html.js",
  "lit-element": "lit-element.js",
  "@lit/reactive-element": "reactive-element.js",
};
const pkgDirs = Object.fromEntries(Object.keys(PKGS).map((k) => [k, pkgRoot(k)]));
const importMap = { imports: {} };
for (const [k, entry] of Object.entries(PKGS)) {
  importMap.imports[k] = `/_pkg/${k}/${entry}`;
  importMap.imports[`${k}/`] = `/_pkg/${k}/`;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const HTML = `<!doctype html>
<html lang="en" data-theme="light" class="lustrous-root">
<head>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="/dist/lustrous-theme.css" />
  <script type="importmap">${JSON.stringify(importMap)}</script>
</head>
<body>
  <div id="sibling">Background content</div>
  <main id="stage"></main>
  <script type="module">
    import "/dist/components/lustrous-button/lustrous-button.js";
    import "/dist/components/lustrous-text-input/lustrous-text-input.js";
    import "/dist/components/lustrous-text-area/lustrous-text-area.js";
    import "/dist/components/lustrous-badge/lustrous-badge.js";
    import "/dist/components/lustrous-modal/lustrous-modal.js";
    import "/dist/components/lustrous-popover/lustrous-popover.js";

    window.__runPerfSuite = async () => {
      const stage = document.getElementById("stage");
      const waitAll = (els) => Promise.all(els.map((e) => e.updateComplete));

      // Warm up class/stylesheet adoption once so measurements reflect steady-state runtime
      const warm = document.createElement("lustrous-button");
      warm.textContent = "Warm";
      stage.append(warm);
      await warm.updateComplete;
      warm.remove();

      // 1. Primitive Batch Mount (80 elements)
      const tMount0 = performance.now();
      const frag = document.createDocumentFragment();
      const mounted = [];
      for (let i = 0; i < 50; i++) {
        const b = document.createElement("lustrous-button");
        b.textContent = "Action " + i;
        frag.append(b);
        mounted.push(b);
      }
      const inputs = [];
      for (let i = 0; i < 20; i++) {
        const inp = document.createElement("lustrous-text-input");
        inp.setAttribute("label", "Field " + i);
        inp.setAttribute("value", "Initial " + i);
        frag.append(inp);
        mounted.push(inp);
        inputs.push(inp);
      }
      for (let i = 0; i < 10; i++) {
        const bg = document.createElement("lustrous-badge");
        bg.textContent = "Tag " + i;
        frag.append(bg);
        mounted.push(bg);
      }
      stage.append(frag);
      await waitAll(mounted);
      const primitiveBatchMountMs = performance.now() - tMount0;

      // 2. Form Batch Update (20 text-inputs + 10 auto-grow textareas)
      const areas = [];
      const areaFrag = document.createDocumentFragment();
      for (let i = 0; i < 10; i++) {
        const ta = document.createElement("lustrous-text-area");
        ta.setAttribute("label", "Notes " + i);
        ta.setAttribute("auto-grow", "");
        areaFrag.append(ta);
        areas.push(ta);
      }
      stage.append(areaFrag);
      await waitAll(areas);

      const tForm0 = performance.now();
      for (let i = 0; i < inputs.length; i++) {
        inputs[i].value = "Updated long value that triggers overflow check " + i;
      }
      for (let i = 0; i < areas.length; i++) {
        areas[i].value = "Line 1\\nLine 2\\nLine 3 for auto-grow batch " + i;
      }
      await waitAll([...inputs, ...areas]);
      const formBatchUpdateMs = performance.now() - tForm0;

      stage.replaceChildren();

      // 3. Modal Open/Close Cycle + Clean Disconnect Teardown
      const modal = document.createElement("lustrous-modal");
      modal.setAttribute("label", "Perf Modal");
      modal.innerHTML = '<button slot="trigger">Open</button><div><input aria-label="Q" /><button>Done</button></div>';
      stage.append(modal);
      await modal.updateComplete;

      const tModal0 = performance.now();
      modal.open = true;
      await modal.updateComplete;
      modal.open = false;
      await modal.updateComplete;
      const modalCycleMs = performance.now() - tModal0;

      // Open then immediately disconnect to verify clean teardown
      modal.open = true;
      await modal.updateComplete;
      modal.remove();
      const scrollLockCleared = document.documentElement.style.overflow === "";

      // 4. Modal Popover Open/Close Cycle + Clean Inert Teardown
      const pop = document.createElement("lustrous-popover");
      pop.setAttribute("heading", "Perf Popover");
      pop.setAttribute("close-label", "Close");
      pop.innerHTML = '<button slot="trigger">Open Pop</button><p>Body</p>';
      stage.append(pop);
      await pop.updateComplete;

      const tPop0 = performance.now();
      pop.open = true;
      await pop.updateComplete;
      pop.open = false;
      await pop.updateComplete;
      const popoverCycleMs = performance.now() - tPop0;

      pop.open = true;
      await pop.updateComplete;
      pop.remove();
      const inertCleared = document.querySelectorAll("[inert]").length === 0;

      return {
        primitiveBatchMountMs: Number(primitiveBatchMountMs.toFixed(1)),
        formBatchUpdateMs: Number(formBatchUpdateMs.toFixed(1)),
        modalCycleMs: Number(modalCycleMs.toFixed(1)),
        popoverCycleMs: Number(popoverCycleMs.toFixed(1)),
        scrollLockCleared,
        inertCleared,
      };
    };
    window.__perfReady = true;
  </script>
</body>
</html>`;

const server = createServer((reqObj, res) => {
  const urlPath = (reqObj.url ?? "/").split("?")[0];
  if (urlPath === "/") {
    res.writeHead(200, { "content-type": MIME[".html"] });
    res.end(HTML);
    return;
  }
  let filePath;
  if (urlPath.startsWith("/_pkg/")) {
    const rest = urlPath.slice("/_pkg/".length);
    const pkgName = Object.keys(pkgDirs).find((k) => rest.startsWith(`${k}/`));
    if (pkgName) {
      filePath = resolve(pkgDirs[pkgName], rest.slice(pkgName.length + 1));
      const rel = relative(pkgDirs[pkgName], filePath);
      if (rel.startsWith("..") || isAbsolute(rel)) filePath = undefined;
    }
  } else {
    filePath = resolve(ROOT, urlPath.slice(1));
    const rel = relative(ROOT, filePath);
    if (rel.startsWith("..") || isAbsolute(rel)) filePath = undefined;
  }
  if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  res.writeHead(200, { "content-type": MIME[extname(filePath)] ?? "application/octet-stream" });
  res.end(readFileSync(filePath));
});

server.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address();

let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__perfReady === true, null, { timeout: 10000 });
  const metrics = await page.evaluate(() => window.__runPerfSuite());

  const checks = [
    { name: "Primitive batch mount (80 els)", value: `${metrics.primitiveBatchMountMs} ms`, budget: `< ${BUDGETS.primitiveBatchMountMs} ms`, pass: metrics.primitiveBatchMountMs < BUDGETS.primitiveBatchMountMs },
    { name: "Form batch update (30 fields)", value: `${metrics.formBatchUpdateMs} ms`, budget: `< ${BUDGETS.formBatchUpdateMs} ms`, pass: metrics.formBatchUpdateMs < BUDGETS.formBatchUpdateMs },
    { name: "Modal open/close cycle", value: `${metrics.modalCycleMs} ms`, budget: `< ${BUDGETS.modalCycleMs} ms`, pass: metrics.modalCycleMs < BUDGETS.modalCycleMs },
    { name: "Popover open/close cycle", value: `${metrics.popoverCycleMs} ms`, budget: `< ${BUDGETS.popoverCycleMs} ms`, pass: metrics.popoverCycleMs < BUDGETS.popoverCycleMs },
    { name: "Clean teardown (scroll lock + inert)", value: `${metrics.scrollLockCleared && metrics.inertCleared ? "clean" : "leaked"}`, budget: "0 leaks", pass: metrics.scrollLockCleared && metrics.inertCleared },
    { name: "Console / page errors", value: `${errors.length}`, budget: "0", pass: errors.length === 0 },
  ];

  const allPassed = checks.every((c) => c.pass);
  const report = { status: allPassed ? "PASS" : "FAIL", budgets: BUDGETS, metrics, errors, checks };

  if (AS_JSON) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log("Lustrous Runtime Performance & Teardown Scorecard");
    console.log("=================================================");
    for (const c of checks) {
      console.log(`[${c.pass ? "PASS" : "FAIL"}] ${c.name}: ${c.value} (budget ${c.budget})`);
    }
    if (errors.length > 0) {
      console.log("Errors:", errors);
    }
    console.log(`\nOverall: ${report.status}`);
  }
  process.exitCode = allPassed ? 0 : 1;
} finally {
  await browser?.close();
  server.close();
}
