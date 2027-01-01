# Lustrous Design System — Principles, Vision, Metrics & Review Charter

This document defines the **vision**, **design & engineering principles**, **measurable self-assessment budgets**, and **directional charter for reviewing external repositories** for `@ghchinoy/lustrous-lit`.

Where [DESIGN.md](../DESIGN.md) specifies the *visual grammar* (Mineral Slate & Sapphire palette, typography, elevation, shapes, and Do's/Don'ts), this document defines *why* those choices exist, *how* we measure whether Lustrous itself upholds them, and *how* we evaluate other codebases against them.

---

## 1. Vision

> **Build calm, standards-native UI primitives that feel crafted for high-density technical workspaces, compose cleanly across any framework or static HTML document, and remain verifiable by automated metrics—not guesswork.**

Lustrous exists to close the gap between throwaway utility styling and bloated framework-locked component libraries:

- **Web Platform First:** Prefer native browser capabilities (`@layer`, Shadow DOM, Declarative Shadow DOM SSR, `ElementInternals`, Popover API, `<dialog>`, CSS `@container`, `:dir(rtl)`, `color-mix()`) over JavaScript polyfills and framework abstractions.
- **Framework-Agnostic Longevity:** Ship pure Lit 3 Custom Elements (`<lustrous-*>`) with zero runtime dependencies beyond `lit`, working identically in React, Vue, Svelte, Astro, Eleventy, Go/Python server templates, or plain HTML.
- **Self-Verifying Craft:** Every principle below maps to an automated local check (`pnpm assess`, `pnpm assess:perf`, `pnpm check:clean`, `pnpm test:ssr`, `pnpm test:a11y`, `pnpm test:visual`) so quality is enforced proactively inside this repository rather than reactively via external audits.

---

## 2. Guiding Design & Engineering Principles

### Principle 1 — Color Theory & Perceptual Contrast Parity
Lustrous's **Mineral Slate & Sapphire** palette is engineered as a **semantic role system**, never a raw swatch table:

- **Paired Role Contract:** Every background or container role (`background`, `surface`, `surface-container*`, `primary`, `primary-container`, `positive-container`, `warning-container`, `error-container`, `category-*`, `code-background`) pairs explicitly with a calibrated foreground (`on-*`) token.
- **Independent Dual-Theme Calibration:** Dark mode (`#0B0F17` Obsidian Slate) is never an algorithmic inversion of light mode (`#F8FAFC` Mineral Slate). Surfaces step upward in lightness (`#0B0F17` → `#111827` → `#151D2E` → `#1A2336` → `#232F46` → `#2E3C56`) while semantic containers shift to deep jewel fills (`#064E3B`, `#78350F`, `#7F1D1D`) to prevent halation and preserve calm contrast.
- **Adaptive State Mixing:** Hover (`8%`), focus (`10%`), and pressed (`13%`) state layers derive dynamically from `color-mix(in srgb, currentColor <pct>, transparent)` so interactive feedback adapts across custom themes without bespoke hover hex tokens.
- **Hard Measurements (`pnpm assess`):**
  - **WCAG 2.2 AA Normal Text (`≥ 4.5:1`):** Every text × surface/container token pair in both light and dark themes must pass `≥ 4.5:1` contrast (verified directly from `dist/theme/index.js`).
  - **WCAG 2.2 AA Non-Text / UI Boundaries (`≥ 3.0:1`):** Control outlines (`outline` on `surface`) and signature `2px` selection borders (`primary` on `surface` / `surface-container`) must pass `≥ 3.0:1`.
  - **APCA Perceptual Diagnostics (`Lc`):** Tracked alongside WCAG 2.2 ratios to surface perceptual legibility gaps on dark surfaces.
  - **Forced-Colors Structural Fallback:** Elevated cards, overlays, and selection rings must remain legible under `@media (forced-colors: active)` via explicit `CanvasText` / `ButtonBorder` / `Highlight` rules.

### Principle 2 — Lit Web Component Separation & Modularity
Components must remain **small, composable, tree-shakable, and loosely coupled**:

- **Strict Leaf vs. Composite Boundary:** Leaf primitives (`lustrous-text`, `lustrous-box`, `lustrous-flex`, `lustrous-grid`, `lustrous-badge`, `lustrous-divider`, `lustrous-icon`, `lustrous-button`) must not pull in overlay or navigation subtrees. Composite components (`lustrous-dialog`, `lustrous-popover`, `lustrous-sidebar`, `lustrous-select`) may compose specific child components, never the root barrel.
- **Single Base Class (`LustrousElement`):** Every component extends `LustrousElement` (never raw `LitElement`) so theme auto-installation, WebKit media-query sheet refresh, and SSR `slotchange` replay are uniform.
- **Granular Icon Subpaths:** Components import only the specific icons they need (`dist/icons/<name>.js` + `dist/icons/runtime.js`), never `dist/icons/all.js`.
- **Hard Measurements (`pnpm assess`):**
  - **Zero Circular Component Imports:** The `lustrous-*` component dependency graph must be a strict DAG (`0` cycles).
  - **Zero Root Barrel / All-Icons Leaks:** `0` components importing `src/index` or `icons/all`.
  - **Per-Component Bundle Budgets (ratchet gates on compiled `dist/components/*/*.js`):**
    - Median component gzip size: `≤ 3.5 KiB` (current baseline `~3.0 KiB`)
    - P95 component gzip size: `≤ 10.5 KiB` (current baseline `~9.7 KiB`)
    - Maximum single module gzip size: `≤ 28.0 KiB` (multi-element modules `lustrous-sidebar` / `lustrous-menu`; stretch target `< 12 KiB` per element)
    - Single-icon subpath bundle (`tests/icon-treeshake.test.mjs`): `< 6 KiB` unminified.
  - **Coupling Budget:** Maximum direct component fan-out `≤ 10` (composite shell `lustrous-sidebar`; all other components `≤ 4`), and `≥ 40%` of the catalog remains pure leaf components (`0` component dependencies; stretch target `≥ 50%`).

### Principle 3 — Strict CSP & Zero-FOUC Declarative SSR
Lustrous must work in hardened enterprise and government environments with `Content-Security-Policy: style-src 'self'` (no `'unsafe-inline'`) and server-side rendering:

- **Zero Inline `style=` Attributes:** Dynamic geometry and runtime state pass strictly through private `--_lustrous-*` CSSOM custom properties (`this.style.setProperty(...)`) consumed by static `css` templates.
- **SSR-Safe Lifecycle:** No browser globals (`window`, `document`, `ResizeObserver`, `getComputedStyle`, `showPopover`, `showModal`) in module scope, field initializers, `constructor()`, `willUpdate()`, or `render()`.
- **Hard Measurements:**
  - `pnpm check:clean`: `0` inline `style=` attributes across `src/components/**/*.ts` and `0` banned clean-room identifiers.
  - `pnpm test:ssr`: All 54 components render cleanly via `@lit-labs/ssr` and hydrate in Chromium with `0` console errors and `0` pre-JS FOUC.

### Principle 4 — Non-Bubbling Events & Top-Layer Overlay Isolation
- **Encapsulated Public Events:** All public `lustrous-*` events dispatch with `{ bubbles: false, composed: false }` so nested controls never leak state changes into ancestor `<lustrous-tabs>`, `<lustrous-dialog>`, or `<lustrous-sidebar>` containers. Native `input` and `change` remain standard-bubbling for `<form>` delegation.
- **Native Top-Layer Surfaces:** Popovers, menus, tooltips, selects, and modals render in the browser's top layer (`[popover]` / `<dialog>.showModal()`) with `floatingResetCss`, `dismissedAt = -Infinity`, Escape-scope coordination, and deterministic focus restoration.
- **Zero-Defect Accessibility:** Keyboard operability (without nesting interactive wrappers or overriding disabled controls), roving tabindex, logical RTL properties, and `prefers-reduced-motion: reduce` collapse are non-negotiable.

### Principle 5 — Runtime Performance & Supply-Chain Hygiene
Performance regressions and security drift must be caught locally before reaching CI or external scanners:

- **Batched DOM Reads/Writes:** Post-render geometry reads (overflow scrims, textarea auto-grow, anchored floating placement) batch via microtasks or `requestAnimationFrame` rather than forcing per-instance synchronous layouts.
- **Lazy Overlay Mounting:** Closed overlays and responsive mobile drawers defer heavy child DOM until opened.
- **Hard Measurements (`pnpm assess:perf` & `pnpm assess`):**
  - **Primitive Batch Mount (80 elements):** `< 250 ms` in headless Chromium.
  - **Overlay Open/Close Cycle (`<lustrous-modal>`, `<lustrous-popover>`):** `< 100 ms` per cycle.
  - **Form Batch Update (20 `<lustrous-text-input>` + 10 `<lustrous-text-area>`):** `< 120 ms` total.
  - **Closed-Overlay Laziness:** `0` eager mobile bottom sheets, split-button menus, or lightbox media DOM/network requests when `open = false`.
  - **`N` vs `4N` Scaling Check:** Modal open with `100` → `400` light-DOM children stays `< 150 ms` and `< 8×` ratio (guards against `O(N²)` regressions).
  - **320px Reflow & Target Size:** `0 px` horizontal overflow at `320px` width (WCAG 2.2 SC 1.4.10) and `≥ 24×24px` interactive hit targets (WCAG 2.2 SC 2.5.8).
  - **Clean Teardown:** `0` lingering `overflow: hidden` scroll locks or `inert` attributes after overlay disconnect.
  - **Adversarial Complexity / ReDoS Gate:** `bidi.ts` (`32–36 KB` unclosed brackets, deep nested RTL parentheticals, technical path storm) `< 150 ms` each; `audit-lustrous.mjs` (`30.5 KB` crafted HTML) `< 250 ms`.
  - **CI Supply-Chain & Link/Image Gate:** `100%` of external GitHub Actions `uses:` references pinned to 40-char commit SHAs, read-only top-level workflow `permissions`, `referrerpolicy="no-referrer"` on all component `<img>` tags, `rel=` on all `<a>` tags with `target=`, and `sanitizeHref()` on all dynamic `href=` bindings.

---

## 3. Directional Statement: How We Review Other Repositories

When auditing or reviewing an external repository—whether a consumer application, a candidate migration, or an adjacent Web Components codebase—we follow a consistent, evidence-first posture.

### Our Stance
1. **Measure First, Opine Second:** Every review begins with deterministic tooling ([`audit-lustrous.mjs`](../plugins/lustrous-lit/skills/lustrous-reviewer/scripts/audit-lustrous.mjs), `tsc`, Lighthouse/axe, or bundle analysis) before subjective critique. Every finding cites an exact `file:line`, rule ID, or WCAG/CSP criterion.
2. **Respect Host Boundaries:** We enforce *design-system invariants* (CSP safety, token integrity, WCAG 2.2 AA accessibility, overlay/focus correctness, SSR hydration safety) and *advise*—never dictate—on host-specific business logic, routing, or state management.
3. **Prefer Standards & Primitives Over One-Off Overrides:** When reviewing UI code, we look for opportunities to replace ad-hoc `<div class="flex">` wrappers, `!important` overrides, custom z-index modals, and hardcoded hex colors with declarative `<lustrous-*>` primitives, `--lustrous-*` tokens, and unlayered `@layer lustrous` overrides.
4. **Calibrate Visual Craft Against `DESIGN.md`:** Visual hierarchy reviews check tonal surface stepping, single-primary-CTA discipline (`variant="accent"` vs `tonal`/`outline`/`bright`), heading step-down (`26px` → `18px` → `15px` → `13px`), `44px` touch targets, and dual-theme parity rather than personal taste.

### Three External Review Modes

| Mode | When Used | Primary Checklist & Tools |
| :--- | :--- | :--- |
| **1. Consumer App Audit** | Reviewing an app or PR built with `@ghchinoy/lustrous-lit` | Run `audit-lustrous.mjs` (`CSP-01`, `TOK-01`–`03`, `ICO-01`, `A11Y-01`/`04`, `OVR-01`/`02`, `SSR-01`) + manual review via [`lustrous-reviewer`](../plugins/lustrous-lit/skills/lustrous-reviewer/SKILL.md) + visual check against [DESIGN.md](../DESIGN.md). |
| **2. Migration / Adoption Assessment** | Evaluating a non-Lustrous app or legacy component library considering adoption | Inventory existing components vs. the 54-component Lustrous catalog, identify token/theme mapping gaps, flag CSP/SSR/a11y blockers, and produce a phased incremental migration plan (shell → primitives → forms → overlays). |
| **3. Companion / Adjacent Repo Review** | Reviewing a sibling Lit/Web Components library or plugin | Verify clean separation of concerns, CSS custom property & `@layer` interoperability, non-bubbling custom event conventions, strict CSP compatibility, tree-shaking hygiene, and WCAG 2.2 AA keyboard/focus behavior. |

### Severity Tiers for External Reviews

| Tier | Classification | Criteria |
| :--- | :--- | :--- |
| **P0 — Blocker** | Security / CSP / Crash | Breaks `style-src 'self'` CSP (`CSP-01`), introduces XSS/ReDoS/supply-chain risk, crashes SSR (`SSR-01`), or traps keyboard focus. |
| **P1 — High** | WCAG 2.2 A/AA & Token Integrity | Missing accessible names (`A11Y-01`), broken contrast (`< 4.5:1` text / `< 3:1` UI), nested interactive controls, unknown `--lustrous-*` tokens (`TOK-02`), or dropped overlay clicks (`OVR-01`). |
| **P2 — Medium** | Architecture & Visual Craft | Hardcoded hex colors (`TOK-03`), `var()` fallbacks masking theme drift (`TOK-01`), missing `e.target === e.currentTarget` guards (`OVR-02`), ununderlined prose links (`A11Y-04`), or `DESIGN.md` hierarchy drift. |
| **P3 — Polish** | Ergonomics & Optimization | Ad-hoc layout wrappers replaceable by `<lustrous-flex>`/`<lustrous-grid>`, unnecessary eager overlay bundles, or minor spacing/typography tuning. |

---

## 4. Running Self-Assessment Locally & Periodic Cadence

```bash
# Static self-assessment: Color contrast (WCAG 2.2 + APCA), Lit component separation,
# bundle & coupling budgets, link/CI security hygiene, and adversarial ReDoS timing
pnpm assess
pnpm assess --json

# Runtime performance, closed-overlay laziness, N-vs-4N scaling, 320px reflow,
# WCAG 2.2 target size, and overlay teardown benchmarks in headless Chromium
pnpm assess:perf

# Full self-contained Markdown scorecard (runs check:clean + sync-plugin + assess + assess:perf)
pnpm assess:report
pnpm assess:report --out /tmp/lustrous-scorecard.md
```

### Recommended Periodic Cadence
- **Every PR (Automated CI):** `pnpm check:clean`, `pnpm assess`, `pnpm assess:perf`, `pnpm test:ssr`, `pnpm test`.
- **Pre-Release / Bi-Weekly Manual Self-Audit:** Run `pnpm assess:report` to produce a full self-contained Markdown scorecard across all static, security, complexity, and runtime pillars.
- **Monthly / Quarterly Fleet Hygiene:** Run the global `repo-health-audit` workflow for dependency/CVE upgrades, Node/pnpm/Playwright toolchain freshness, and companion repository (`agent-skills`) sync.
