# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Common Changelog](https://common-changelog.org/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.9.0] - 2027-01-01

_Minor ergonomics, accessibility, and governance release: adds collapsible Find-in-Page (`until-found`) expansion, dialog form-submission actions, icon-button loading and 44px touch-target expansion, overlay `aria-description` forwarding, image CORS support, snackbar/popover positioning ergonomics, banner action links and slots, horizontal tab overflow scroll controls, and built-in quantitative self-assessment gates (`docs/principles.md`, `pnpm assess`, `pnpm assess:perf`, `pnpm assess:report`)._

### Added

- **Collapsible disclosure (`<lustrous-collapsible-container>`):** Added `searchable-when-collapsed` (`hidden="until-found"` + `beforematch` listener) so browser Find-in-Page automatically expands collapsed sections and emits `lustrous-toggle`.
- **Dialog form submission & layout (`<lustrous-dialog>`, `LustrousButtonBase`):** Added `form` attribute association on `LustrousButtonBase` (resolving `<form id="...">` across Shadow DOM boundaries) plus `primary-action-type`, `secondary-action-type`, `primary-action-form`, `secondary-action-form`, and `actions-layout` (`"end" | "stacked" | "split"`) on `<lustrous-dialog>`.
- **Icon-button loading & WCAG 2.2 touch targets (`<lustrous-icon-button>`, `<lustrous-togglable-icon-button>`):** Added `loading` (renders `<lustrous-spinner size="xs">`, sets `aria-busy="true"`, suppresses clicks while busy) and `touch-target` (expands invisible hit area via `::before` to `44×44px` on compact `s`/`xs` buttons without shifting visual layout, WCAG 2.2 SC 2.5.8).
- **Overlay `aria-description` forwarding (`<lustrous-modal>`, `<lustrous-dialog>`, `<lustrous-bottom-sheet>`, `<lustrous-sidebar-drawer>`, `<lustrous-photo-lightbox>`, `<lustrous-video-lightbox>`):** Forwarded `aria-description` onto inner `<dialog>` / inline dialog surfaces.
- **Media & overlay positioning (`<lustrous-image>`, `<lustrous-snackbar>`, `<lustrous-popover>`):** Added reflected `crossorigin` on `<lustrous-image>` (preserving `referrerpolicy="no-referrer"`), CSSOM-backed `offset` on `<lustrous-snackbar>`, and `collision-padding` on `<lustrous-popover>`.
- **Banner action links & slots (`<lustrous-banner>`):** Added `primary-action-href` / `secondary-action-href` (sanitized via `sanitizeHref()`), `target`, `rel` (auto-applying `noopener noreferrer` on `_blank`), `disabled` props, and optional `heading`, `media`, and `actions` slots.
- **Tabs overflow scroll controls (`<lustrous-tabs>`):** Added `size="s"` compact variant and `overflow-controls` (`scroll-left-label`, `scroll-right-label`) backed by `ResizeObserver` + rAF-batched overflow measurement with RTL and `prefers-reduced-motion` support.
- **Design-system charter & self-assessment gates (`docs/principles.md`, `scripts/assess-*.mjs`):** Added `pnpm assess`, `pnpm assess:perf`, and `pnpm assess:report` covering WCAG 2.2 + APCA color contrast, Lit component separation/coupling/gzip budgets, link/CI supply-chain hygiene, adversarial ReDoS timing, closed-overlay laziness, `N`-vs-`4N` scaling, 320px reflow, target size, and overlay teardown.

## [0.8.4] - 2027-01-01

_Accessibility and security hardening patch: prevents `ModalTriggerController` from nesting interactive wrappers or overriding disabled controls, eliminates cubic tag-scanning in `audit-lustrous.mjs` `A11Y-04`, and scopes GitHub Pages write permissions strictly to the `deploy` job._

### Fixed

- **Accessibility (`ModalTriggerController`): prevent nested interactive wrappers and disabled control overrides (WCAG 2.2 SC 4.1.2 & SC 2.4.3):** Updated `ModalTriggerController` (`src/internal/modal-trigger.ts`) to recognize native and Lustrous interactive controls regardless of `disabled` or `tabindex="-1"`, detect interactive descendants inside wrapper elements without adding `role="button"` or `tabindex="0"` to the wrapper, place `aria-haspopup="dialog"` on the resolved interactive target (cleaning it up on unbind), and ignore clicks originating from disabled controls or descendants.

### Security

- **CLI hardening (`plugins/lustrous-lit/skills/lustrous-reviewer/scripts/audit-lustrous.mjs`): single-pass $O(N)$ `A11Y-04` landmark scan:** Replaced the per-link prefix rescans in `A11Y-04` with a single linear forward tag pass tracking prose and `nav` / `role="navigation"` depths (plus incremental line counting), reducing a 30.5 KB adversarial input from ~3.65 s to ~30 ms.
- **CI/CD hardening (`.github/workflows/pages.yml`): least-privilege `build` job permissions:** Restricted top-level `permissions` in `pages.yml` to `contents: read` and moved `pages: write` and `id-token: write` strictly onto `jobs.deploy.permissions` so third-party build steps cannot mint OIDC tokens or call Pages APIs.

## [0.8.3] - 2026-12-31

_Accessibility and security hardening release: ensures keyboard access for non-interactive modal triggers, sends `no-referrer` on banner and snackbar images, eliminates polynomial ReDoS in `audit-lustrous.mjs`, and hardens GitHub Actions workflows with least-privilege permissions and commit SHA pinning._

### Fixed

- **Accessibility (`ModalTriggerController`, `<lustrous-photo-lightbox>` stories): keyboard access for non-interactive modal triggers (WCAG 2.2 SC 2.1.1 & SC 4.1.2):** Upgraded `ModalTriggerController` (`src/internal/modal-trigger.ts`) so non-interactive triggers slotted into `slot="trigger"` receive `tabindex="0"`, `role="button"`, `alt`-derived `aria-label` when unlabelled, and `Enter` / `Space` activation (cleaning up added attributes cleanly when rebound or replaced), and updated `<lustrous-photo-lightbox>`'s `Interactive` story to use `<lustrous-pressable slot="trigger">`.

### Security

- **Privacy (`<lustrous-banner>`, `<lustrous-snackbar>`): image `referrerpolicy` hardening:** Added `referrerpolicy="no-referrer"` to rendered `<img>` elements in `<lustrous-banner>` and `<lustrous-snackbar>`, matching `<lustrous-image>` and lightbox components so external image requests never leak host `Referer` headers.
- **CLI hardening (`plugins/lustrous-lit/skills/lustrous-reviewer/scripts/audit-lustrous.mjs`): linear-time `A11Y-04` landmark scan:** Replaced the backtracking `role="navigation"` negative-lookahead regex with linear tag-depth tracking (`isInsideRoleNavigation`) to eliminate polynomial ReDoS stalls on untrusted HTML/TS files.
- **CI/CD hardening (`.github/workflows/`):** Scoped top-level `permissions` in `release.yml` to `contents: read` (keeping `contents: write` and `id-token: write` strictly on the `publish` job) and pinned all 23 external GitHub Actions references across all four workflows to immutable 40-character commit SHAs.

## [0.8.2] - 2026-12-30

_Accessibility patch release: fixes modal `<lustrous-popover>` open/close keyboard focus restoration and restores full dark-mode & platter token inheritance for slotted lightbox controls on light-mode pages._

### Fixed

- **Accessibility (`<lustrous-popover>`): modal open/close focus restoration (WCAG 2.2 SC 2.4.3):** Captured `focusWasInside` in `willUpdate()` before `render()` unmounts panel content, deferred Escape focus restoration until `closePopoverPanel()` releases the `inert` modal lock, focused `.panel` synchronously before locking outside subtrees when a newly mounted shadow child (`[part="close-button"]`, `[part="actions"] lustrous-button`) has not finished its first update, and awaited child `updateComplete` in `getUpdateComplete()` so focus lands reliably on the initial control on open and returns to `slot="trigger"` on close.
- **Accessibility (`<lustrous-photo-lightbox>`, `<lustrous-video-lightbox>`): full dark token inheritance for slotted controls (WCAG 2.2 SC 1.4.3 & SC 1.4.11):** Restored full `lustrousDarkDeclarations` (all dark color, categorical, and platter tokens) on `LustrousLightboxBase`'s `<dialog>` so slotted `slot="actions"` controls (`<lustrous-kbd>`, `<lustrous-segmented-control>`, `<lustrous-badge>`, `<lustrous-box>`, menus) maintain full WCAG AA dark-mode contrast even on light-mode pages.

## [0.8.1] - 2026-12-29

_Text-editing pass-throughs, Stitch-calibrated `DESIGN.md`, and overlay/form performance release: forwards `spellcheck`, `autocorrect`, and `autocapitalize` onto native text inputs, eliminates quadratic modal focus scans and per-instance form layout thrashing, defers closed mobile popover drawers, and ships a validated root `DESIGN.md`._

### Added

- **Text-editing attribute forwarding (`<lustrous-text-input>`, `<lustrous-text-area>`, `<lustrous-search-bar>`):** Added shared `src/internal/text-editing-attrs.ts` helpers and `HTMLElement`-compatible `spellcheck`, `autocorrect`, and `autocapitalize` attributes/properties (plus `inputmode` forwarding on `<lustrous-text-area>` and optional `autocomplete`/`inputmode` on `<lustrous-search-bar>`), forwarding normalized content attributes (`spellcheck="false"`, `autocorrect="off"`, `autocapitalize="none"`) directly to the inner Shadow DOM `<input>`/`<textarea>` for Safari/WKWebView compatibility while omitting them when unset to preserve platform defaults ([#31]).
- **Stitch-calibrated `DESIGN.md` & CI token-sync guard:** Added root `DESIGN.md` adhering to the Design Alpha specification (published on npm via `exports`/`files` and mirrored into `plugins/lustrous-lit/skills/lustrous-lit/assets/DESIGN.md`) with automated YAML frontmatter vs `src/theme/tokens.ts` verification in `scripts/sync-plugin.mjs` and `.github/workflows/release.yml`.

### Changed

- **Performance (`<lustrous-modal>`, `src/internal/floating.ts`): O(N) modal initial-focus lookup:** Added `isFocusable(el)` and replaced `firstFocusable([n]) === n` in `LustrousModal` so opening modals, dialogs, bottom sheets, sidebar drawers, shortcut modals, and lightboxes no longer runs redundant descendant `querySelector` scans on every non-focusable node.
- **Performance (`<lustrous-popover>`): deferred closed mobile drawer:** Gated `<lustrous-bottom-sheet>` rendering in `mobile-drawer` mode behind `(open && !blocked) || keepingDrawerMounted` (unmounting after `lustrous-open-change-complete`), avoiding eager bottom-sheet upgrades for closed mobile popovers.
- **Performance (`<lustrous-text-input>`, `<lustrous-text-area>`): microtask-batched layout reads:** Batched post-render overflow scrim reads (`scheduleTextInputOverflowBatch`) and textarea auto-grow measurements (`scheduleAutoGrowMicrotask` sharing the 5-phase `flushAutoGrowQueue` engine) across all fields updated in the same microtask turn—skipping DOM layout reads completely on empty fields while preserving `await el.updateComplete` readiness before first paint.
- **Meridian Studio reference app (`examples/app`):** Lazy-loaded closed overlays (`lustrous-bottom-sheet`, `lustrous-code-block`, `lustrous-dialog`, `lustrous-photo-lightbox`, `lustrous-popover`) on demand in `services-page.ts`.

## [0.8.0] - 2026-12-28

_Event-isolation release: eliminates shared-event collisions between nested controls and ancestor containers by making all public `lustrous-*` component events non-bubbling and non-composed (`bubbles: false, composed: false`), adds explicit cancelable wrapper forwarding, and enforces container event guards (`OVR-02`) in the reviewer linter._

### Added

- **Static container event-guard audit rule (`OVR-02`):** Implemented rule `OVR-02` in `plugins/lustrous-lit/skills/lustrous-reviewer/scripts/audit-lustrous.mjs` using a brace-aware tag/handler parser to warn on unguarded inline or same-file method-reference `@lustrous-change`, `@lustrous-toggle`, `@lustrous-action`, and `@lustrous-close-request` listeners on container elements (`<lustrous-tabs>`, `<lustrous-sidebar>`, `<lustrous-dialog>`, `<lustrous-collapsible-card>`, `<lustrous-collapsible-container>`, `<lustrous-popover>`, `<lustrous-modal>`, `<lustrous-bottom-sheet>`, `<lustrous-side-panel>`, `<lustrous-keyboard-shortcuts-modal>`).

### Changed

- **Breaking (Events): non-bubbling, non-composed public `lustrous-*` events (`bubbles: false, composed: false`):** Switched all public component `CustomEvent` dispatches (`lustrous-change`, `lustrous-toggle`, `lustrous-action`, `lustrous-close-request`, `lustrous-select`, `lustrous-clear`, `lustrous-open-change-complete`, `lustrous-open-change`, `lustrous-submenu-open-change`, `lustrous-click`, `lustrous-copy`, `lustrous-search`, `lustrous-snack-dismiss`, `lustrous-actions-open-change`, `lustrous-items-open-change`, `lustrous-edit-commit`, `lustrous-edit-cancel`) across all 24 dispatching modules to `{ bubbles: false, composed: false }` (matching native `<details>` `toggle`, Popover `toggle`, and `<dialog>` `close`). Nested form controls or overlays (in light DOM or Shadow DOM) can no longer collide with ancestor `<lustrous-tabs>`, `<lustrous-sidebar>`, `<lustrous-dialog>`, or disclosure listeners. Direct element listeners (`@lustrous-*`, `el.addEventListener(...)`) continue working unchanged, and form-associated controls retain bubbling native `input` (`bubbles: true, composed: true`) and `change` (`bubbles: true, composed: false`) events for `<form>`-level delegation. If your app delegated `lustrous-*` events on an ancestor element, bind directly on the emitting component or listen to native `change`/`input` on `<form>`.
- **Explicit cancelable wrapper forwarding (`<lustrous-dialog>`, `<lustrous-popover>`, `<lustrous-keyboard-shortcuts-modal>`, `<lustrous-sidebar-drawer>`):** Replaced implicit Shadow DOM event leakage with explicit cancelable forwarding of `lustrous-close-request`, `lustrous-action`, and `lustrous-open-change-complete` across composite overlay wrappers, and decoupled `<lustrous-sidebar>` → `<lustrous-sidebar-drawer>` mobile dismissal onto a dedicated internal cancelable `lustrous-sidebar-collapse-request` event.

### Fixed

- **Meridian Studio reference app (`examples/app`):** Added `e.target !== e.currentTarget` guards on `<lustrous-tabs @lustrous-change>` in Theme Studio (`theming-page.ts`, where changing the slotted Reviewer Role `<lustrous-select>` previously collided with tab selection) and on `<lustrous-dialog @lustrous-action>` in `services-page.ts`.

## [0.7.1] - 2026-12-28

_Performance, SSR, and bundle-size patch release: deduplicates and minifies theme CSS, hoists duplicate TypeScript `__decorate` helpers with zero runtime dependencies, defers closed split-button menus and tooltip bubbles, trims per-instance lightbox dark CSS, and optimizes large-menu navigation._

### Changed

- **Performance (`src/theme/theme.ts`, `scripts/build-css.mjs`): merged light selectors & minified theme CSS:** Combined `:root` and explicit `[data-theme="light"]` / `[data-lustrous-theme="light"]` light token declarations into a single rule and emitted compact CSS directly (shrinking `dist/lustrous-theme.css` from 37.9 kB to 29.5 kB) while preserving exact `getComputedStyle()` values for every `--lustrous-*` token and nested theme island.
- **Performance (`scripts/minify-lit-templates.mjs`): zero-dependency `__decorate` helper hoisting:** Extended the post-`tsc` AST pass to hoist all 57 duplicate TypeScript inline `__decorate` helpers across `dist/**/*.js` into a single internal `dist/internal/ts-decorate.js` ESM import with composed `.js.map` source maps (104.0 KiB total saved across `dist/` with zero runtime dependencies).
- **Performance (`<lustrous-split-button>`): deferred closed menu & memoized items:** Rendered `[part="caret"]` directly with `aria-haspopup="menu"` / `aria-expanded`, lazy-mounted `<lustrous-menu>` on first caret activation, and memoized `.items` on `(actions, disabled)`, cutting closed SSR HTML from 24.9 kB to 8.9 kB (1 shadow root).
- **Performance (`<lustrous-lightbox-base>`): minimal lightbox dark-token subset:** Derived `lightboxDarkDeclarations` (the 23 dark color tokens + `derivedThemeDecls` referenced by lightbox chrome and shadow children) programmatically from `tokens.ts`, trimming per-instance closed lightbox SSR HTML from 23.6 kB to 19.2 kB without FOUC on SSR `open` lightboxes.
- **Performance (`<lustrous-tooltip>`, `<lustrous-sidebar-item>`): lazy bubble materialization & content-gated BiDi:** Deferred light-DOM `[slot="bubble"]` creation and bubble pointer listeners until open or required for native same-root `aria-describedby`, gated `fillBubble()` BiDi rendering on content changes, and guarded unchanged `truncationTarget` / `anchor` assignments in `LustrousSidebarItem.updated()`.
- **Performance (`<lustrous-menu>`): imperative item tooltips & cached O(1) roving navigation:** Replaced `@state()` tooltip bindings with imperative property sync, cached `enabledItems`, active roving items, and label-overflow checks in `WeakMap`s invalidated on layout/items updates, and deferred `getComputedStyle(this).direction` lookups to `ArrowLeft`/`ArrowRight` keypresses.
- **Meridian Studio reference app (`examples/app`):** Trimmed `examples/app/src/main.ts` to the 14 shell icons + `meridianLogo` and co-located the 22 route-only icon registrations inside their lazy route pages and route-scoped components.

## [0.7.0] - 2026-12-27

_Performance, SSR, build-size, and WCAG 2.2 AA polish release: adds shared 2px selection borders, token-grounded high-contrast text shimmer, 24px bottom-sheet handle targets, deferred closed modal subtrees, hot-path layout/BiDi/highlight optimizations, and a post-`tsc` Lit AST template minifier._

### Added

- **Shared 2px selection border token & mixin (`src/theme/theme.ts`):** Added derived `--lustrous-color-selection-border` token (default `var(--lustrous-color-primary)`) and exported `lustrousSelectionIndicator` from `@ghchinoy/lustrous-lit/theme`, applied across `<lustrous-segmented-control>`, pill `<lustrous-tabs>`, `<lustrous-list-item selected>`, `<lustrous-sidebar-item active>`, `<lustrous-menu>` selected items, `<lustrous-pressable selected>`, and selected toggle buttons to guarantee ≥ 3:1 non-text contrast without layout shift or focus-ring collision (WCAG 2.2 SC 1.4.11).
- **Custom shimmer peak token (`<lustrous-text>`):** Documented `@cssprop --lustrous-text-shimmer-color` for customizing the highlight sweep on `<lustrous-text shimmer>` and `lustrousTextShimmer` hosts.
- **Static link-underline audit rule (`A11Y-04`):** Added warning rule `A11Y-04` in `plugins/lustrous-lit/skills/lustrous-reviewer/scripts/audit-lustrous.mjs` flagging `<lustrous-link underline="none">` inside body prose (`<p>`, `<lustrous-text>`, `<lustrous-prose-text>`) or outside `<nav>` landmarks (WCAG 2.2 SC 1.4.1 / F73).
- **Post-`tsc` Lit AST template minifier (`scripts/minify-lit-templates.mjs`):** Added a TypeScript 5.9 AST pass after `tsc` (and a production-only Vite plugin in `examples/app/vite.config.ts`) that minifies Lit `css`, `html`, and `svg` tagged templates while preserving quoted CSS strings, `calc(...)` spacing, descendant pseudo-classes, and whitespace-sensitive `<pre>`/`<code>`/`<textarea>`/`<script>`/`<style>` templates, composing updated `.js.map` source maps (~76–84 KiB saved across `dist/`).
- **Shared internal controllers (`src/internal/aria-describedby-mirror.ts`, `src/internal/modal-trigger.ts`):** Extracted a dirty-gated IDREF mirror helper shared by `AccessibleDescriptionController` and `FormAriaController` and a shared modal trigger-slot controller powering deferred modal overlays.

### Changed

- **High-contrast `<lustrous-text shimmer>` & `lustrousTextShimmer` (`src/components/lustrous-text/lustrous-text.ts`):** Replaced alpha-mask shimmer with a token-grounded `background-clip: text` highlight sweep maintaining ≥ 4.5:1 contrast across every interpolated sRGB frame and all 10 surfaces in light and dark themes (WCAG 2.2 SC 1.4.3), resetting cleanly under `prefers-reduced-motion: reduce` and `forced-colors: active`.
- **Hardened `<lustrous-link underline="none">` (`src/components/lustrous-link/lustrous-link.ts`):** Restored underlines on `:hover:not(.disabled)` and inside `@media (forced-colors: active)` and documented that `underline="none"` is reserved for standalone navigation lists (WCAG 2.2 SC 1.4.1 / G182).
- **Performance (SSR & closed overlays): deferred closed modal subtrees (`<lustrous-modal>`, `<lustrous-bottom-sheet>`, `<lustrous-dialog>`, `<lustrous-keyboard-shortcuts-modal>`, `<lustrous-photo-lightbox>`, `<lustrous-video-lightbox>`):** Added reactive `isSurfaceMounted` lifecycle state on `LustrousModal` and gated closed subtrees while keeping `<slot name="trigger">` wired via `ModalTriggerController`, reducing every closed modal overlay to 1 shadow root and 0 nested custom elements in `@lit-labs/ssr` output.
- **Performance (`<lustrous-select>`): imperative O(1) active highlight & delegated events:** Converted `activeIndex` to a non-reactive field updating `.active` and `aria-activedescendant` imperatively with zero Lit re-renders on keyboard or hover, stepped directly over options without allocating arrays, guarded `syncFormValueAndValidity()`, and delegated option listeners on `.listbox`.
- **Performance (`<lustrous-text-area>`, `<lustrous-text-input>`): batched rAF auto-grow & zero-read scrim metrics:** Added a 5-phase shared `requestAnimationFrame` resize batch queue, skipped `height: 0px` collapses on monotonic appends and min-height steady state, avoided forced `scrollTop` layout writes when not scrolled, and passed pre-measured `{ offset, max }` metrics into `updateOverflow()`.
- **Performance (`<lustrous-prose-text>`, `src/internal/bidi.ts`): incremental streaming BiDi:** Added safe whitespace and RTL isolation boundary scanning with cumulative prefix caches, `O(1)` `firstElementChild !== null` checks, microtask-coalesced `MutationObserver`/`slotchange` reads, and single-delta `applyDelta()` scope updates for linear `O(L)` append streaming.
- **Performance (`<lustrous-box>`, `<lustrous-sidebar-scroll-area>`, `installLustrousTheme`):** Precomputed `FREE_VALUE_MAP` and iterated only `changed.keys()` in `LustrousBox.willUpdate()`; cached sticky sidebar header heights from `ResizeObserverEntry.borderBoxSize` with coalesced syncs; and skipped adopting the duplicate JS theme stylesheet in `installLustrousTheme()` when a linked `lustrous-theme.css` already defines core tokens on `:root`.
- **Meridian Studio reference app (`examples/app`):** Extracted lightweight `theme-brand-state.ts` and lazy-loaded `overview-page.js` and `theme-presets.js` on demand in `app-shell.ts`.

### Fixed

- **`<lustrous-bottom-sheet>` handle target size (`src/components/lustrous-bottom-sheet/lustrous-bottom-sheet.ts`):** Raised `[part="handle"]` to `min-height: 24px` (`box-sizing: border-box`, bottom padding `var(--lustrous-space-s)`) to meet WCAG 2.2 SC 2.5.8 Target Size (Minimum) across standalone sheets and `mobile-drawer` dialogs/popovers.

## [0.6.1] - 2026-12-26

### Added

- **Shared `AccessibleDescriptionController` (`src/internal/accessible-description.ts`):** Added an SSR-safe Lit `ReactiveController` that forwards host `aria-description` and mirrors live `MutationObserver`-backed `aria-describedby` IDREFs into a shadow-local `.sr-only` span across `<lustrous-pressable>` (including `<lustrous-segmented-list-button>` and `<lustrous-segmented-list-link>`), `<lustrous-link>`, interactive `<lustrous-list-item>`, and `<lustrous-button>` / icon buttons (WCAG 2.2 SC 4.1.2 / 1.3.1), restoring tooltip descriptions and external caption links across Shadow DOM boundaries.
- **External modal registry exports (`src/theme/shortcuts.ts`, `src/internal/modal-registry.ts`):** Exported `registerExternalModal()` and `unregisterExternalModal()` so third-party or unfocused external modals can block Lustrous shortcuts and overlay Escape handling in O(1) time without DOM crawling.

### Changed

- **Performance (standalone overlay bundles): decoupled `ShortcutScopeRegistry` (`src/internal/shortcut-scope.ts`):** Extracted overlay Escape scope layering out of `src/theme/shortcuts.ts` and updated `<lustrous-modal>`, `<lustrous-tooltip>`, `<lustrous-select>`, `<lustrous-side-panel>`, `<lustrous-popover>`, and `<lustrous-menu>` to import `LustrousShortcutScopeController` directly, allowing bundlers to tree-shake `ShortcutManager` and `parseShortcutChord` from standalone overlay subpaths.
- **Performance (`ShortcutManager`): O(depth) keydown modal check:** Replaced synchronous full-document and shadow-root `querySelectorAll("*")` crawls during matching shortcut and Escape dispatch with O(1) registry lookups plus O(depth) `event.composedPath()` and `activeElement` ancestry checks.
- **Performance (`LustrousScrollFocusController`): batched rAF read/write phases & pooled `ResizeObserver`:** Split scroll-focus measurement into a shared module-level read-then-write animation frame backed by `observeResize()` and passed pre-read `scrollTop` / `scrollLeft` into `<lustrous-scrollable-box>` to eliminate O(N) mount/resize layout thrashing.
- **Performance (BiDi & menu scope observation):** Memoized BiDi direction and technical-token scans per `(text, dir)` in `<lustrous-prose-text>` (eliminating the double RTL range scan) and `<lustrous-sidebar-item>`, and filtered `MutationRecord[]` with rAF-coalesced `getComputedStyle` checks in `<lustrous-menu>` so unrelated `document.body` churn performs zero style reads.
- **Meridian Studio reference app (`examples/app`):** Linked `@ghchinoy/lustrous-lit/theme.css` and added a Vite `transformIndexHtml` plugin injecting `<link rel="preload" as="font" type="font/woff2" crossorigin>` for hashed primary Latin WOFF2 subsets so theme styling and webfonts fetch in parallel with scripts.

### Fixed

- **Sticky sidebar header focus occlusion (`<lustrous-sidebar-scroll-area>`):** Observed active `sticky-header-replacement` heights via `observeResize()` and synced them to `scrollPaddingTop` on `<lustrous-scrollable-box>` so upward `Shift+Tab` keyboard focus is never hidden behind sticky sidebar headers (WCAG 2.2 SC 2.4.11).

## [0.6.0] - 2026-12-24

_Visual & accessibility polish release: recalibrates elevated-surface semantic tokens to WCAG 2.2 AA (≥ 4.5:1), adds non-color cues for selected states, progress tracks, links, and timeline milestones, enables wrap-by-default reflow at 320px / 200% zoom, and optimizes floating positioning and closed-overlay rendering._

### Added

- **Shared `lustrousTextWrap` primitive (`src/theme/theme.ts`) & `formFieldChromeStyles` (`src/internal/form-field-chrome.ts`):** Exported `lustrousTextWrap` from `@ghchinoy/lustrous-lit/theme` for wrap-by-default text reflow (`overflow-wrap: anywhere; min-width: 0; white-space: normal`) and unified label/supporting/error chrome across `<lustrous-text-input>`, `<lustrous-text-area>`, and `<lustrous-select>`.
- **Opt-in `<lustrous-list-item truncate>`:** Added reflected `truncate` attribute for single-line ellipsis on wide viewports that automatically falls back to multi-line wrapping on mobile viewports (`<= 768px`).
- **Spoken keyboard shortcut helpers (`src/theme/shortcuts.ts`):** Exported `getSpokenShortcutKey()` and `getSpokenShortcutLabel()` mapping macOS/arrow keycap glyphs (`⌃`, `⌥`, `⇧`, `⌘`, `←`, `→`, `↑`, `↓`, `⏎`, `⌫`, `⎋`) to spoken names, and wired `sr-only` spoken output into `<lustrous-kbd>` while keeping visual glyphs `aria-hidden="true"`.
- **Accessible status & badge defaults (`src/theme/labels.ts`, `<lustrous-timeline-item>`, `<lustrous-icon-button>`):** Added localized `completed`, `currentStep`, `upcoming`, and `unreadNotification` keys to `LustrousLabels`, added `badge-label` with `aria-describedby` unread announcements on `<lustrous-icon-button>` and `<lustrous-togglable-icon-button>`, and added default status labels plus `aria-current="step"` on active `<lustrous-timeline-item>` rows.
- **Internal performance registries (`src/internal/prose-scope.ts`, `src/internal/modal-registry.ts`, `src/internal/resize-observer.ts`):** Extracted decoupled prose-scope reconnection, O(1) open-modal tracking, and a pooled module-level `ResizeObserver` helper.

### Changed

- **WCAG 2.2 AA elevated-surface token recalibration (`src/theme/tokens.ts`, `<lustrous-box>`):** Recalibrated `lightColors` (`tertiary: #0d6861`, `positive: #046a4d`, `warning: #92400e`) and `darkColors` (`accent: #73b3fd`, `error: #fb8c8c`, `on-surface-variant: #a0afc4`) plus `user-bubble` `--lustrous-text-muted` so every foreground/elevated-surface pair (`surface-container-high`, `surface-container-highest`, `user-bubble`) meets ≥ 4.5:1 contrast across both themes, enforced by expanded automated contrast tests in `src/theme/theme.test.ts`.
- **Non-color state cues & contrast boundaries (WCAG 2.2 SC 1.4.1 / 1.4.3 / 1.4.11):** Added 2px primary inset borders on selected toggle buttons (`button-base.ts`) and `<lustrous-pressable selected>`, a 1px high-contrast outline on `<lustrous-progress-bar>` tracks, resting dotted underlines on `<lustrous-link underline="hover">`, a ≥ 4.65:1 foreground floor on `<lustrous-text shimmer>`, forced-colors contrast border on `<lustrous-badge-indicator>`, and three visually distinct `<lustrous-timeline-item>` marker shapes (filled checkmark for `past`, ringed dot for `active`, hollow outline for `future`) across light, dark, and `forced-colors` themes.
- **Wrap-by-default reflow (WCAG 2.2 SC 1.4.4 / 1.4.10):** Removed hardcoded single-line truncation and fixed heights across `<lustrous-list-item>`, `<lustrous-code-block>` headers, `<lustrous-badge>` default/compact pills, `<lustrous-text-input>`, `<lustrous-text-area>`, and `<lustrous-select>`, and made `<lustrous-elicitation>` an inline-size container that collapses both `binary` and `multiple` grids to single-column row cards on narrow widths.
- **Performance (floating positioning): shared rAF read-before-write scheduler (`src/internal/floating.ts`):** Batched active `autoPosition()` updates into one frame-aligned read-then-write pass with `composedContains()` Shadow DOM ancestor scroll filtering, cached natural sizes, diffed style writes, measured dimensions passed to `onPlaced` (eliminating layout reads in `<lustrous-popover>`), and guarded `--_lustrous-select-min-width` writes in `<lustrous-select>`.
- **Performance (overlays): open-gated body rendering:** Deferred rendering hidden body subtrees while closed across `<lustrous-select>`, `<lustrous-menu>` (root, desktop submenus, and item tooltip), `<lustrous-popover>`, and `<lustrous-keyboard-shortcuts-modal>` (retaining modal body until `lustrous-open-change-complete`), preserving ARIA shells and exit transitions while cutting closed-state SSR HTML and DOM node counts.
- **Performance (controllers & inputs):** Deferred `LustrousScrollFocusController` measurements to `requestAnimationFrame` with `active` gating and dirty-checked observers; replaced `<lustrous-side-panel>` Escape DOM scans with O(1) `hasOpenModal()`; replaced `<lustrous-menu>` full-document Tab scans with an incremental flat-tree walker; microtask-batched `<lustrous-radio-group>` syncs; pooled `ResizeObserver` instances and rAF-coalesced scroll scrims in `<lustrous-text-input>` / `<lustrous-text-area>`; and decoupled subpath component imports from `lustrous-prose-text` / `lustrous-popover`.
- **Meridian Studio reference app (`examples/app`):** Split routes and shortcuts modal via cached dynamic `import()` and registered only the 42 used built-in icons (reducing entry chunk from `769 kB` → `329 kB` raw, `169 kB` → `71 kB` gzip); unified required-field validation and responsive wrapping on `#settings`; fixed AA theme preset contrast on `#theming`; wrapped KPI and service cards for 320px / 200% zoom; and upgraded `#services` topology diagrams to `6.35:1` connectors with non-color AZ status labels and an `aria-describedby` summary.

### Fixed

- **Interactive widget ARIA semantics (WCAG 2.2 SC 4.1.2):** Scoped `<lustrous-tabs>` `aria-controls` to active tabs with matching slotted panels, blocked disabled tab selection while preserving a roving tab stop, and replaced fixed heights with `min-height`; added `aria-expanded` / `aria-pressed` support on `<lustrous-pressable>`; switched `<lustrous-segmented-control>` to `role="group"` with native `<button>` + `aria-pressed`; appended `meta` to `<lustrous-sidebar-item>` descriptions; un-nested `<lustrous-banner clickable>` headings/descriptions from its stretched overlay button (`position: absolute` preserved above `.state-layer.state-layer`); forwarded host `aria-label` on `<lustrous-modal>`; and omitted `aria-expanded` on non-interactive `<lustrous-popover>` triggers.

### Security

- **BiDi linear-time prefix run-end precomputation (`src/internal/bidi.ts`):** Eliminated O(N²) worst-case scanning on repeated technical prefix characters via an O(N) `nextNonPrefix` `Int32Array` lookup table.

## [0.5.0] - 2026-12-23

_Accessibility-driven default updates: `<lustrous-video-lightbox>` now defaults `autoplay` to `false` (WCAG 2.2 SC 1.4.2) and `<lustrous-snackbar>` notifications with an `action` now default to persistent (`duration: 0`, `dismissible: true`; WCAG 2.2 SC 2.2.1)._

### Added

- **Shared `FormAriaController` & form error/helper associations (`src/internal/form-aria.ts`) ([#23]):** Added SSR-safe host `aria-invalid` forwarding and `MutationObserver`-backed Shadow DOM `aria-describedby` mirroring across all 7 form controls (`<lustrous-text-input>`, `<lustrous-text-area>`, `<lustrous-search-bar>`, `<lustrous-select>`, `<lustrous-checkbox>`, `<lustrous-switch>`, and `<lustrous-radio-group>`), added `error` support and disabled-aware validation to `<lustrous-checkbox>` and `<lustrous-switch>`, and wired leading/trailing affixes, captions, and debounced/threshold polite character-count announcements on text fields.
- **Shared `LustrousScrollFocusController` (`src/internal/scroll-focus.ts`) ([#16]):** Extracted a `ResizeObserver`-backed reactive controller and `scrollFocusRingCss` helper driving conditional `tabindex="0"` and inset `:focus-visible` outlines on overflowing scroll containers across `<lustrous-scrollable-box>`, `<lustrous-dialog>`, `<lustrous-popover>`, `<lustrous-bottom-sheet>`, and `<lustrous-keyboard-shortcuts-modal>` (WCAG 2.2 SC 2.1.1).
- **Accessible `<lustrous-bottom-sheet>` handle toggle & localized sheet labels ([#17]):** Upgraded `[part=handle]` to an accessible `<button type="button">` with `aria-expanded`, `expand-label` / `collapse-label` overrides, `LustrousLabels.expandSheet` / `collapseSheet` defaults, drag-vs-click disambiguation (`DRAG_CLICK_THRESHOLD = 4`), and peek-state vertical scrolling (WCAG 2.2 SC 2.5.7, 2.1.1, 4.1.2).
- **`<lustrous-video-lightbox>` audio description tracks & `muted` playback ([#15]):** Added `descriptions-src`, `descriptions-label`, `descriptions-srclang` (`<track kind="descriptions">`), and `muted` attributes for WCAG 2.2 SC 1.2.3 / 1.2.5 compliance.
- **`<lustrous-select>` native `autocomplete` support ([#21]):** Added `autocomplete` attribute backed by a visually hidden native `<select>` (`aria-hidden="true"`, `tabindex="-1"`) for browser autofill (WCAG 2.2 SC 1.3.5).
- **Shared `DocumentListenersController` (`src/internal/document-listeners.ts`) ([#25]):** Extracted a Lit reactive controller attaching global `document` keyboard listeners only while overlays are open and connected across `<lustrous-menu>`, `<lustrous-modal>`, `<lustrous-select>`, `<lustrous-side-panel>`, and `<lustrous-tooltip>`.
- **`<lustrous-sidebar-item>` `rel` attribute:** Exposed reflected `rel` property forwarded through `resolveLinkRel(this.target, this.rel)`.

### Changed

- **Default change (`<lustrous-video-lightbox>`): opt-in `autoplay` & visible controls ([#15]):** Changed `autoplay` default from `true` to `false` (honoring `prefers-reduced-motion: reduce` when opted in), revealed `<video controls>` immediately without hiding behind a loading spinner when not autoplaying, and fired `load` on `loadedmetadata` as well as `loadeddata`.
- **Default change (`<lustrous-snackbar>`): persistent action toasts & focus guard ([#14]):** Notifications with an `action` now default to `duration: 0` and `dismissible: true` (explicit `duration` still honored), and `raise()` defers `hidePopover()`/`showPopover()` until keyboard focus leaves `[part=viewport]` so stack updates never drop focus.
- **Default change (`<lustrous-side-panel>`): takeover focus-on-open ([#22]):** `focus-on-open` now defaults to `true` when `presentation="takeover"` (`focus-on-open="false"` opts out) and `false` when `presentation="split"`.
- **Performance (`ShortcutManager`): key-indexed dispatch & lazy scope/modal checks ([#26]):** Indexed shortcut registrations by normalized key with `event.code` fallback and lazy modal/scope evaluation plus O(V) cycle-safe top-scope resolution, eliminating full-DOM walks on normal typing.
- **Performance (`<lustrous-prose-text>`): incremental delta propagation & cached word counts ([#27]):** Replaced exponential nested-scope re-registration cascades with linear `applyDelta()` propagation and cached `countProseWords()` results per text value.
- **Performance (`LustrousElement`): WebKit-gated breakpoint sheet refresh ([#30]):** Gated the adopted-stylesheet breakpoint cache refresh to WebKit engines with WeakMap viewport-width filtering, ref-counted active sheets, and lazy epoch invalidation on reconnect.
- **Performance (`<lustrous-popover>`): O(depth) snackbar modal-lock exemptions ([#28]):** Added `src/internal/snackbar-registry.ts` so modal popovers compute exempt snackbar ancestors once per open instead of recursively crawling every DOM element and ShadowRoot.
- **Performance (`<lustrous-photo-lightbox>`, `<lustrous-video-lightbox>`): gate media on open/exiting ([#29]):** Deferred mounting stage media and ambient backdrops until open and unmounted after exit completes, preventing closed-state network fetches and freeing decoded media buffers.
- **Performance (`<lustrous-text-input>`, `<lustrous-text-area>`): single-pass layout sync ([#24]):** Coordinated `adjustHeight()` and `updateOverflow()` via `syncLayout()` inside `updated()`, halving forced synchronous layouts per keystroke.

### Fixed

- **`<lustrous-select>` APG combobox focus & naming ([#21]):** Kept DOM focus on `#combobox` with `aria-activedescendant`, composed accessible names with the selected value, fixed `Shift+Tab` exit, and prevented option `mousedown` from stealing combobox focus (WCAG 2.2 SC 4.1.2, 2.5.3).
- **`<lustrous-search-bar>` empty `Escape` propagation & IME guard ([#10]):** Scoped `Escape` handling to non-empty, enabled, non-composing queries so empty `Escape` keeps focus on the input and propagates cleanly to dismiss ancestor overlays (`<lustrous-modal>`, `<lustrous-popover>`, split `<lustrous-side-panel>`).
- **Lightbox close-button Tab order, gallery boundary focus & Meridian Studio navigation ([#22]):** Moved the lightbox close button first in DOM/Tab order, added boundary focus fallback when previous/next gallery buttons disable, and wired Meridian Studio route titles, history `<main>` focus, and live service filter status announcements.
- **Checkbox double announcement & switch `aria-required` semantics ([#23]):** Fixed `<lustrous-checkbox>` double screen-reader label announcement while preserving whole-row click targeting, and emitted `aria-required` with switch-specific validation messaging on `<lustrous-switch>`.

### Security

- **Case-insensitive `_blank` link `rel` hardening (`src/internal/url.ts`) ([#13]):** Added shared `resolveLinkRel(target, rel)` defaulting omitted `rel` to `"noopener noreferrer"` for all ASCII case variants of `_blank` (`_blank`, `_BLANK`, `_Blank`) across all 8 anchor-rendering elements (`<lustrous-link>`, `<lustrous-button>`, `<lustrous-icon-button>`, `<lustrous-togglable-icon-button>`, `<lustrous-pressable>`, `<lustrous-list-item>`, `<lustrous-menu>`, and `<lustrous-sidebar-item>`).
- **BiDi linear-time regexes & bounded recursion depth (`src/internal/bidi.ts`) ([#11], [#12]):** Eliminated polynomial ReDoS backtracking in `EMAIL_RE` and `MULTI_SEGMENT_PATH_RE` and capped recursive parenthetical token scanning at `MAX_PARENTHETICAL_SCAN_DEPTH = 8` to prevent call-stack exhaustion on deeply nested input.
- **Dev/test tooling hardening (`scripts/validate-plugins.sh`, `scripts/serve-static.mjs`, `scripts/ssr-hydrate.mjs`) ([#18], [#19], [#20]):** Eliminated shell-to-Python string interpolation via `sys.argv`/heredoc in plugin validation, and enforced `127.0.0.1` loopback binding, malformed URI `400` handling, canonical path containment, and stream error handling in static and SSR test servers.

## [0.4.1] - 2026-12-22

### Added

- **`<lustrous-elicitation>` `heading-level` & `button-aria-label`:** Added configurable `heading-level` (`2`–`6`, default `3`, rendering semantic `<h2>`–`<h6>`) to prevent skipped heading levels when placed directly under `<h1>`, explicit `button-aria-label` for the `single` action button, and a localized `continue` default (`"Continue"`) in `LustrousLabels` (`src/theme/labels.ts`).
- **`lustrous-reviewer` static auditor (`audit-lustrous.mjs`):** Added `A11Y-01` warnings flagging `<lustrous-elicitation>` tags that bind `.items` without an explicit `variant`, combine `variant="single"` with `.items`, or omit `button-text` / `button-aria-label` on `variant="single"`.

### Fixed

- **`<lustrous-elicitation>` default-variant inference & WCAG 2.2 SC 4.1.2 button naming:** When `variant` is omitted and `.items` is non-empty, `<lustrous-elicitation>` now automatically infers `"binary"` (2 items) or `"multiple"` (1 or 3+ items) instead of silently hiding `.items` and rendering an unlabeled icon-only button; when `single` mode has empty `button-text`, the action button now receives an accessible name from `button-aria-label`, `heading`, or `getLustrousLabels().continue`, with one-time client-side `console.warn` diagnostics on explicit `variant="single"` misuse.

## [0.4.0] - 2026-12-20

_Subpath component imports (`@ghchinoy/lustrous-lit/components/*`) now register only each component's built-in internal icons; register app-level icons via `@ghchinoy/lustrous-lit/icons` or `@ghchinoy/lustrous-lit/icons/all` (root `@ghchinoy/lustrous-lit` continues to register all 303 core icons automatically)._

### Added

- **Tree-shakeable icon modules & side-effect-free runtime (`@ghchinoy/lustrous-lit/icons`, `/icons/*`, `/icons/runtime`, `/icons/all`) ([#8]):** Split all 303 core icons and 24 filled overrides into individual `/* @__PURE__ */` modules (`defineLustrousIcon()`), cutting ~58 KiB of unused inline SVG code from lightweight subpath component bundles while preserving synchronous `@lit-labs/ssr` rendering and `LustrousCustomIconMap` augmentation.
- **Derived `--lustrous-focus-ring-color` token (`src/theme/theme.ts`) ([#5]):** Added theme-scoped `--lustrous-focus-ring-color` (default `var(--lustrous-color-on-surface)`) across light, dark, system, and nested `[data-theme]` scopes, wired into `lustrousFocusRing` and synced into `plugins/lustrous-lit` (`catalog.json` & `rules-data.json`).
- **Shared `HoverIntentController` & `AriaDescriptionBinder` (`src/internal/hover-intent.ts`, `src/internal/a11y.ts`) ([#7]):** Added reusable Lit reactive hover-intent coordination (`150ms` hover bridge, pointer/focus persistence) and non-clobbering `aria-describedby` / `aria-description` wiring across `<lustrous-tooltip>`, `<lustrous-popover>`, and `<lustrous-menu>`.
- **Offline font-subsetting script (`scripts/process-fonts.py`) ([#9]):** Added a reproducible `fontTools` CLI for clamping variable axes, splitting `latin` / `latin-ext` subsets with zero codepoint loss, and inspecting WOFF2 tables (`--inspect`).

### Changed

- **Breaking (subpath icon registration) ([#8]):** Importing `@ghchinoy/lustrous-lit/components/<tag>` (including `components/lustrous-icon`) no longer bundles the full 303-icon catalog—each component registers only its own built-in internal icons. Applications using subpath imports should register the icons they pass to `icon="..."` / `<lustrous-icon name="...">` before importing components via `registerLustrousIcons({ ... })` from `@ghchinoy/lustrous-lit/icons` or import `@ghchinoy/lustrous-lit/icons/all`.
- **Performance (fonts): split `unicode-range` subsets & clamped Google Sans Flex axes ([#9]):** Split bundled OFL-1.1 WOFF2 fonts into on-demand `latin` and `latin-ext` (including Latin Extended Additional / Vietnamese) subsets and clamped **Google Sans Flex** variable axes to the active design-system envelope (`wght` `400–700`, `wdth` `98–100`, `ROND` `0–25`, `opsz` `8–44`), reducing initial Latin-only WOFF2 transfer by **63.4%** (`425 KiB → 156 KiB`).
- **Performance (`<lustrous-scrollable-box>`): coalesced & clamped scroll scrim updates ([#3]):** Split `measure()` from lightweight `requestAnimationFrame`-coalesced scrim offset updates, eliminating `getComputedStyle()` calls and CSS custom property writes during mid-list scrolling and when `scrim="none"`.
- **Default visible focus rings & WCAG 2.2 SC 2.4.7 / 1.4.11 contrast ([#5]):** Enabled inset focus rings by default on overflowing `<lustrous-scrollable-box>` elements (`focus-ring="outset"` / `"false"` still supported), added 2px inset focus outlines on focused read-only `<lustrous-text-input>` / `<lustrous-text-area>`, unclipped inset focus rings on `<lustrous-code-block>` `<pre>`, and calibrated outset vs. inset/descendant focus-ring contrast on `background="code"` and `background="surface-inverted"` across `<lustrous-box>`, `<lustrous-pressable>`, and `<lustrous-scrollable-box>`.
- **Documentation & Agent Skills (`plugins/lustrous-lit`):** Updated `README.md`, `docs/authoring-components.md`, `docs/theming.md`, component READMEs, and the `lustrous-lit`, `lustrous-component-author`, and `lustrous-reviewer` skills and starter templates for tree-shakeable icons, SSR hydration ordering, font subsets, `--lustrous-focus-ring-color`, and `href` sanitization.

### Fixed

- **WCAG 2.2 SC 1.4.13 / 4.1.2 overlay accessibility ([#7]):** Made `<lustrous-tooltip>` bubbles hoverable (`pointer-events: auto`) with hover-bridge persistence and capture-phase scoped `Escape` dismissal; kept hover-opened `<lustrous-popover>` and `<lustrous-menu>` open while keyboard focus is inside; made disabled `<lustrous-menu>` items with `item.tooltip` keyboard-focusable (`aria-disabled="true"`) while keeping activation inert; and prevented anchored tooltips from self-closing when the pointer returns to their anchor.
- **BiDi linear-time bracket precomputation (`src/internal/bidi.ts`) ([#2]):** Fixed O(N²) worst-case scanning (CWE-407) on repeated unclosed and interleaved brackets in `findTechnicalLtrRanges()` / `renderIsolatedTechnicalTokens()` via O(N) segment bracket precomputation and rewind invalidation.

### Security

- **Anchor `href` URL sanitization (`src/internal/url.ts`) ([#4]):** Added SSR-safe `sanitizeHref()` across all 7 Shadow DOM `<a href>` sinks (`<lustrous-link>`, `<lustrous-button>` / icon buttons, `<lustrous-pressable>`, `<lustrous-list-item>`, `<lustrous-menu>`, `<lustrous-sidebar-header>`, and `<lustrous-sidebar-item>`), stripping ASCII control characters and allowing relative URLs plus `http:`, `https:`, `mailto:`, `tel:`, and `blob:` while omitting `href` for `javascript:`, `vbscript:`, `data:`, and protocol-relative `//` URLs.
- **Font `baseUrl` validation & CSS string escaping (`src/theme/fonts.ts`) ([#6], [#9]):** Hardened `installLustrousFonts()` against CSS injection (CWE-116) by parsing `baseUrl` with `URL`, rejecting raw control characters and non-`http:`/`https:` caller schemes, and escaping `\` / `"` inside `@font-face` `url("...")` while keeping default module-relative bundled fonts working on non-HTTP origins.

## [0.3.1] - 2026-12-17

### Fixed

- **`<lustrous-text heading="1"…"6">` DOM/ARIA heading semantics:** Reflected `role="heading"` and `aria-level` onto the host element (alongside `ElementInternals`) for valid heading levels `1`–`6`—including in `@lit-labs/ssr` output and `<lustrous-prose-text>`—while clearing both when unset and preserving explicit consumer non-heading `role` attributes so Playwright `getByRole("heading")`, `axe-core`, assistive technologies, and light-DOM `aria-labelledby` references work reliably across Chromium, Firefox, and WebKit.

## [0.3.0] - 2026-12-11

### Added

- **Agent Plugins v1.0.0 bundle (`plugins/lustrous-lit`, `.claude-plugin/marketplace.json`):** Packaged `lustrous-lit`, `lustrous-component-author`, and `lustrous-reviewer` skills with automated catalog/rules synchronization (`scripts/sync-plugin.mjs`), plugin validation (`scripts/validate-plugins.sh`), and Modern Web Guidance companion-plugin precedence documentation.

- **New components: `<lustrous-live-region>`, `<lustrous-background-glow>`, and `<lustrous-elicitation>`:**
  - `<lustrous-live-region>`: always-mounted, SSR-safe visually hidden polite live region (`aria-live="polite" aria-atomic="true"`, `part="region"`) with `message`, `announcement-key` empty-commit re-announcement gap, `clear-after-ms` + `lustrous-clear`, and `region-role="status" | ""`.
  - `<lustrous-background-glow>`: decorative `aria-hidden` ambient zero-state wash (`variant="radial" | "linear" | "masked"`, `tint="accent" | "tertiary" | "neutral"`, `animated`), reduced-motion safe and hidden under `forced-colors: active`.
  - `<lustrous-elicitation>`: single/binary/multiple suggestion prompt picker (`heading`, `.items`, `button-text`, `button-icon`, `item-icon`, `lustrous-select`, `lustrous-action`) with BiDi technical token isolation and `forced-colors` `ButtonBorder`/`Highlight` states.
- **Scale, surface-control, `user-bubble` & frosted platter token layers (`src/theme/tokens.ts`, `src/theme/theme.ts`):**
  - Added `typeScale` / `mobileTypeScale` (`--lustrous-type-scale-*`), `buttonSize` (`--lustrous-button-size-{m,s,xs}`), `iconButtonSize` (`--lustrous-icon-button-size-{m,s,xs}`), and `iconScale` (`--lustrous-icon-size-{xs,s,m,l,xl}`) wired into `<lustrous-text>`, `<lustrous-button>`, `<lustrous-icon-button>`, and `renderIcon()`.
  - Added theme-scoped `--lustrous-surface-control` and `--lustrous-button-accent-{background,foreground,muted-foreground}` propagated per contrasting `<lustrous-box background>` and `<lustrous-banner>` surface so tonal buttons adapt dynamically.
  - Added `user-bubble` light/dark color token and `<lustrous-box background="user-bubble">` (with 72% muted text).
  - Added Mineral Slate frosted platter tokens (`platterMaterialLight`, `platterMaterialDark`, `platterMaterialLightColors`, `platterMaterialLightShadows` → `--lustrous-platter-*`) and `<lustrous-menu surface="default" | "glass">` with Shadow DOM–crossing `data-menu-surface` propagation to nested submenus (`prefers-reduced-transparency` and `forced-colors` safe).
- **Meridian Studio (`examples/app`):** Showcased `<lustrous-live-region>`, `<lustrous-text shimmer>`, `<lustrous-background-glow>`, `<lustrous-elicitation>`, `<lustrous-sidebar-icon-button>`, `<lustrous-sidebar-collapse>`, compact inverse badges, and frosted glass menu.
- **Focus-ring tokens & `<lustrous-box>` / `<lustrous-scrollable-box>` `focus-ring`:**
  - Exported `focusRing` (`--lustrous-focus-ring-{width,offset,inset-offset}`) and `menuCompactItem` (`--lustrous-menu-compact-*`) tokens plus `breakpoints.aboveMobile`, `--lustrous-link-underline-{color,thickness}`, `--lustrous-snackbar-{top,bottom}-offset`, and `--lustrous-tooltip-max-width`.
  - Added reflected `focus-ring="true | outset | inset | false"` and `[animate="fade"][data-ending-style]` exit fade on `<lustrous-box>`.
  - Inherited `focus-ring` in `<lustrous-scrollable-box>` via `:state(viewport-focus-visible)` so edge scrims never fade focus rings, plus `mobile-scrim-size`, `scroll-padding-top` / `scroll-padding-bottom`, sticky-start scrim coordination (`notifyStickyStart`, `LUSTROUS_STICKY_START_ATTR`, `suppress-start-scrim`), automatic vertical scrim suppression at `max-height: 480px`, `overflow-edge-threshold` default `2`, and explicit host `dir` handling.
- **`<lustrous-text>` & `<lustrous-prose-text>` `shimmer` + `lustrousTextShimmer`:** RTL-aware `mask-image` alpha shimmer sweep automatically disabled under `prefers-reduced-motion: reduce` and `forced-colors: active`.
- **`<lustrous-icon>` `filled` variants, `collapseEnd`, & 107 curated UI icons (`197 → 304`):** Added `filled` on `<lustrous-icon>` / `<lustrous-chevron-icon>` / `renderIcon()` and `icon-filled` on `<lustrous-icon-button>` backed by 24 explicit `LUSTROUS_FILLED_ICON_NAMES` paths, `LUSTROUS_INLINE_END_ICONS` (`collapseEnd`), and `formatListBulleted` RTL mirroring.
- **Overlay lifecycle, motion & semantics:**
  - Exported `LustrousOpenChangeCompleteEvent` (`lustrous-open-change-complete`) from `@ghchinoy/lustrous-lit/theme`.
  - Added `keep-mounted`, `full-screen`, `dialog-role="dialog" | "alertdialog"`, widened `.returnFocus` / `.finalFocus`, and enter/exit scale & scrim fade motion on `<lustrous-modal>`.
  - Added SSR-safe `slot="header-banner"`, optional `heading`, bidi heading `<lustrous-prose-direction-scope>` wrapping, and `primary-aria-disabled` / `secondary-aria-disabled` on `<lustrous-dialog>`.
  - Added `root-tag="aside" | "div"`, `panel-role="complementary" | "main" | "region"`, `close-on-escape`, and split `border-radius` on `<lustrous-side-panel>`.
  - Added `captureLightboxOriginRect()`, `.originRect` WAAPI FLIP enter/reverse-exit transitions, and `cross-origin` / `ambient-cross-origin` on `<lustrous-photo-lightbox>` and `<lustrous-video-lightbox>`.
  - Added passive `interactive="false"` coachmark mode on `<lustrous-popover>`.
- **`<lustrous-menu>` upgrades:** `density="responsive" | "compact"` with Shadow DOM–crossing `data-menu-density`, `min-width`, RTL-aware `align-offset`, `collision-avoidance` (backed by `FloatingCollisionAvoidance`), cancelable `lustrous-open-change`, `initial-focus-target`, widened `.returnFocus`, `return-focus-on-escape`, `.companionElement` toolbar focus bridging, `onOpenChange` + `lustrous-submenu-open-change`, `badgeTone`, `ariaHasPopup`, `ariaCurrent`, opt-in `closeOnClick` on toggles, and `<lustrous-switch decorative>` switch items.
- **`<lustrous-sidebar>` subcomponents & enhancements:** Added `<lustrous-sidebar-collapse>`, `<lustrous-sidebar-icon-button>`, `<lustrous-sidebar-group>`, `0fr`/`1fr` grid collapse, `<lustrous-sidebar as="aside" | "div">`, header `hide-logo` / `dismiss-variant="leading-menu"` / `logo-label` / `.anchorElement`, sticky `header-replacement` scrim coordination, item `leading` slot / `as="div"` / tri-state `pressed` / `badge-placement` / `has-pending-icon` / lazy detached actions menu / `lustrous-actions-open-change` & `lustrous-items-open-change`, `<bdi>` isolation on `<lustrous-sidebar-message>`, and `<lustrous-sidebar-drawer>` `data-lustrous-prose-direction-reset` + `reconnectProseScopes()`.
- **Control & display enhancements:** `<lustrous-badge>` `variant="inverse"` and `size="compact"`; `<lustrous-banner>` `slot="leading-media"`, action variants & `aria-description` forwarding, `mobile-layout="column"`, `row-alignment`, and `title-as`; `<lustrous-tabs>` `align="start" | "center"`, focus-ring bleed padding, `48px` tab min-width, and `44px` mobile min-height; `<lustrous-switch decorative>`; `<lustrous-snackbar>` top/bottom offset tokens, mobile full-width layout, `thumbnail`, and `data-position`; `<lustrous-timeline-item compact>`; `LustrousButtonBase` & `<lustrous-pressable>` focusable `aria-disabled="true"` and `aria-description` forwarding.

### Changed

- **Storybook 11.0.3:** Upgraded `storybook`, `@storybook/addon-docs`, and `@storybook/web-components-vite` from `10.6.3` to `11.0.3`.
- **Pooled `MediaQueryList` listeners (`src/theme/media.ts`):** `LustrousMediaController` and `LustrousViewportController` now share a single `MediaQueryList` and `"change"` listener per query string across connected elements.
- **`<lustrous-sidebar-section>` non-landmark headings:** Changed section heading markup from `<header>` to `<div class="section-header">` to avoid nested `banner` landmarks when `<lustrous-sidebar as="div">` is used.
- **`<lustrous-menu>` ancestor-only `MutationObserver`:** Replaced open-menu `subtree: true` observation on `document.body` and shadow roots with ancestor-only attribute and direct-parent childList observation.

### Fixed

- **Modal & bottom-sheet Escape and `aria-modal` handling:** Emitted `aria-modal="true"` only while `open` is true across modal dialogs, bottom sheets, lightboxes, and sidebar drawers; guarded `Escape` against `event.defaultPrevented` from nested popups; unclipped resting vertical overflow on `<lustrous-bottom-sheet>` `.sheet-scroll` and added compact short-landscape (`480px`/`400px`) layout.
- **`<lustrous-popover>` snackbar exemption:** Exempted `[data-lustrous-snackbar-viewport]`, `<lustrous-snackbar>`, and their ancestors across Shadow DOM in `applyModalLock()`.
- **`<lustrous-tooltip>` `aria-describedby` merging:** Preserved existing `aria-describedby` tokens on triggers when opening, closing, or disconnecting tooltips.
- **RTL & forced-colors polish:** Restricted `dir="auto"` on `<lustrous-text-input>` and `<lustrous-text-area>` to non-empty values; added `min-width: 0` on `LustrousButtonBase` `.btn` and slotted children; added `forced-color-adjust: none` on selected buttons and checked checkboxes, `Highlight` specificity on toned `<lustrous-progress-bar>`, `LinkText` on `<lustrous-link>`, `GrayText` on disabled menu items, active hover `::after` suppression on `<lustrous-segmented-control>`, and `prefers-reduced-transparency: reduce` fallback for `scrim-blur`.

## [0.2.0] - 2026-11-23

### Added

- **`<lustrous-sidebar>` `compact-panel` / `mobile` densities, `surface-tone`, `leading-back` header, inline rename & badges:**
  - `density="compact-panel" | "mobile"` and `surface-tone="surface" | "surface-bright"` on `<lustrous-sidebar>` (`compact-panel` renders a `52px` header, `40px` `6px`-radius `body-large` rows, fills container width by default, and lifts the mobile `44px` floor on `size="s"` buttons).
  - `dismiss-variant="trailing-close" | "leading-back"` on `<lustrous-sidebar-header>` with leading `arrowBack` button, omitted empty logo slot when `[slot=logo]` is absent, and keyboard focus handoff on collapse/expand.
  - Inline item renaming on `<lustrous-sidebar-item>` (`editing`, `default-edit-value`, `max-edit-length="128"`, `edit-input-label`) with auto-focused pill `<input part="edit-input">`, cancelable `lustrous-edit-commit` / `lustrous-edit-cancel`, IME & `document.hasFocus()` blur guards, and keyboard focus restoration to the row.
  - `pill-badge` / `slot="badge"` on expanded `<lustrous-sidebar-item>` rows and corner unread indicator dot on collapsed rail icons.
- **`<lustrous-menu>` mobile in-place submenu drill-down & item extensions:**
  - Mobile (`<= 768px`) in-place submenu drill-down with `back-button` header labelled by `getLustrousLabels().backToMainMenu` (`setLustrousLabels({ backToMainMenu })`), `defaultOpen` submenu entry, and RTL-aware `ArrowRight` / `ArrowLeft` navigation.
  - `closeOnClick?: boolean` on `type: "action"` items (`@default true`), `.returnFocus` (`HTMLElement | null`), and item `background?: LustrousBackground` & `trailingContent?: unknown`.
- **`<lustrous-button>` `variant="primary"`:** Explicit `--lustrous-color-primary` / `--lustrous-color-on-primary` variant (excluded from `<lustrous-icon-button>`).
- **`<lustrous-dialog>` `mobile-drawer`, `scrim-blur`, and `focus-heading`:** Modal dialogs adapt to `<lustrous-bottom-sheet default-snap-point="1">` at `<= 768px`, forward `scrim-blur`, and expose `.headingElement` / focusable `<h2>` (`tabindex="-1"`).
- **`<lustrous-bottom-sheet>` `header` / `footer` slots & `<lustrous-scrollable-box>` wrapper:** Fixed `slot="header"` and `slot="footer"`, `scrollable` (`@default true`), and `body-scrim` (`@default "both"`).
- **`<lustrous-scrollable-box>` `scrim-size`:** Per-viewport edge scrim length in pixels (default `36`, scoped so nested boxes do not inherit).
- **`<lustrous-banner>` `clickable`:** Keyboard-operable `<button part="surface">` surface firing `lustrous-click`, with unnested sibling `dismissible` close button.
- **`<lustrous-photo-lightbox>` & `<lustrous-video-lightbox>` `rounded` & `.navigation`:** Larger `l` (`14px`) rounded stage option and `LustrousLightboxNavigation` previous/next tonal buttons + RTL-aware `ArrowLeft` / `ArrowRight` shortcuts.
- **44px mobile touch targets (`<= 768px`):** `size="s"` `<lustrous-button>` and `<lustrous-icon-button>`, `<lustrous-search-bar>`, and `<lustrous-segmented-control>` (via invisible `::before` hit area) enforce `>= 44px` touch targets on mobile viewports.
- **25 new core icons in `<lustrous-icon>`:** `arrowSplit`, `assignment`, `autorenew`, `backspace` (added to `LUSTROUS_DIRECTIONAL_ICONS`), `bookmarkSpark`, `chatPasteGo`, `chatSpark2`, `codeBlocks`, `compareArrows`, `contacts`, `forward10`, `health`, `lassoSelect`, `markChatRead`, `markChatUnread`, `public`, `recordVoiceOver`, `replay10`, `searchActivity`, `smartphone`, `sms`, `stopCircle`, `tts`, `voiceOverOff`, and `wallet`.
- **Interactive Theme & Brand Studio route (`examples/app` `#theming`)** and live Storybook/demo links in `README.md`.

### Changed

- **WCAG 2.1 AA dark contrast & light surface ladder (`src/theme/tokens.ts`):**
  - Lightened dark `on-surface-variant` from `#94a3b8` → `#9aa9be` so muted text on `surface-container-highest` (`#2e3c56`) passes WCAG 2.1 AA (**4.64:1**, previously 4.32:1).
  - Separated light `surface-container-low` (`#f4f7fb`) from `background` (`#f8fafc`) and light `surface-container-highest` (`#d5dee9`) from `outline-variant` (`#cbd5e1`) so adjacent surface tiers and hairline borders remain distinct without breaking light canvas tone.
- **`<lustrous-sidebar>` motion & scroll scrim:** Collapse/expand transition uses `300ms` (`--lustrous-duration-medium300`), collapsing `inert` sections/messages/actions delay `visibility: hidden` by `150ms` for smooth fade-out, and `<lustrous-sidebar-scroll-area>` sets `scrim-size="16"`.
- **`<lustrous-snackbar>` operational note:** Default `max` remains `3` for stacked notifications; set `max="1"` for single-toast replacement mode.

### Fixed

- **`<lustrous-search-bar>` RTL placeholder alignment:** Only applies `dir="auto"` to `<input>` when `value` is non-empty so empty RTL search bars align placeholders next to the leading search icon.
- **`<lustrous-menu>` `open-on-hover`:** Absorbs the first pointer click on a hover-opened trigger while preserving hover-dismiss on pointer leave, closes on the second pointer click, and closes immediately on keyboard activation.
- **`<lustrous-sidebar-item>` hover, active & tooltip behavior:** Keeps `surface-dim` while a nested `.items` menu is open, keeps the row hover pill active while pointing at trailing controls, and anchors the row `<lustrous-tooltip>` directly to the focusable row control.
- **Clean-room hygiene:** Fixed a stray comment in `src/theme/tokens.ts` and tightened `scripts/check-clean.mjs` identifier checks.

## [0.1.0] - 2026-11-16

_Initial release._

### Added

- **Theme, Tokens & Typography (`@ghchinoy/lustrous-lit/theme`, `/theme.css`, `/fonts.css`):** Mineral Slate neutral ramp with Lustrous Sapphire primary/accent, Mineral Teal tertiary, semantic status palettes (`positive`, `warning`, `error`), code syntax tokens, 5-series data visualization tokens, and dual-theme categorical palette (`category-cobalt`, `category-emerald`, `category-amber`, `category-rose`, `category-violet`, `category-teal`) calibrated to WCAG 2.1 AA across light and dark modes inside `@layer lustrous`.
- **Bundled OFL-1.1 Fonts:** Self-hosted Latin + Latin-Extended variable WOFF2 subsets of **Google Sans Flex** and **Google Sans Code** (normal + italic) with `lustrous-fonts.css`, `installLustrousFonts()`, 18-step `typography` scale, and `lustrousType()`.
- **Base Element & Controllers:** `LustrousElement` base class (automatic theme adoption, WebKit shared-stylesheet breakpoint refresh, Declarative Shadow DOM hydration `slotchange` replay), `setLustrousTheme()`, `readLustrousThemePreference()`, `resolveLustrousTheme()`, `setLustrousLabels()`, `LustrousViewportController`, and `LustrousMediaController`.
- **Layout, Surface & Typography Primitives:** `<lustrous-box>`, `<lustrous-flex>` / `<lustrous-flex-item>`, `<lustrous-grid>` / `<lustrous-grid-item>`, `<lustrous-scrollable-box>`, `<lustrous-pressable>`, `<lustrous-link>`, `<lustrous-text>`, and `<lustrous-prose-text>` / `<lustrous-prose-direction-scope>` (automatic BiDi estimation and `<bdi dir="ltr">` technical token isolation).
- **Buttons, Actions & Form-Associated Controls (`ElementInternals`):** `<lustrous-button>`, `<lustrous-icon-button>`, `<lustrous-togglable-button>`, `<lustrous-togglable-icon-button>`, `<lustrous-split-button>`, `<lustrous-action-bar>`, `<lustrous-text-input>`, `<lustrous-text-area>`, `<lustrous-search-bar>`, `<lustrous-select>`, `<lustrous-checkbox>`, `<lustrous-switch>`, and `<lustrous-radio-group>` / `<lustrous-radio>`.
- **Top-Layer Overlays & Notifications:** `<lustrous-tooltip>`, `<lustrous-popover>` (directional SVG arrows, modal `close-label` focus trap with sibling `inert` lock, and `mobile-drawer` bottom-sheet adaptation), `<lustrous-menu>`, `<lustrous-modal>`, `<lustrous-dialog>`, `<lustrous-bottom-sheet>`, `<lustrous-snackbar>` (`showSnack()` / `dismissSnack()`), and `<lustrous-banner>`.
- **Navigation, Disclosure, Display & Media:** `<lustrous-sidebar>` family (including `<lustrous-sidebar-drawer>`), `<lustrous-side-panel>`, `<lustrous-tabs>`, `<lustrous-segmented-control>`, `<lustrous-segmented-list>`, `<lustrous-collapsible-card>`, `<lustrous-collapsible-container>`, `<lustrous-list>`, `<lustrous-timeline>`, `<lustrous-badge>`, `<lustrous-badge-indicator>`, `<lustrous-progress-bar>`, `<lustrous-spinner>`, `<lustrous-skeleton>`, `<lustrous-code-block>`, `<lustrous-image>`, `<lustrous-photo-lightbox>`, and `<lustrous-video-lightbox>`.
- **Icons & Scoped Keyboard Shortcuts:** `<lustrous-icon>`, `<lustrous-chevron-icon>`, `renderIcon()`, `registerLustrousIcons()` with 137 core 24×24 stroke icons, plus `<lustrous-kbd>`, `<lustrous-keyboard-shortcuts-modal>`, `ShortcutManager`, and shortcut reactive controllers.
- **Reference App, Agent Skill & Verification Suite:** **Meridian Studio** (`examples/app`), `.agents/skills/lustrous-lit/SKILL.md`, `custom-elements.json`, Storybook 10 docs, `@lit-labs/ssr` render + hydration checks, Vitest cross-browser unit suites (`chromium`, `firefox`, `webkit`), Playwright visual baselines (`light`, `dark`, `forced-colors`), and `axe-core` WCAG 2.1 AA audits.

[Unreleased]: https://github.com/ghchinoy/lustrous-lit/compare/v0.7.1...HEAD
[0.7.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.6.1...v0.7.0
[0.6.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.3.0...v0.3.1
[#2]: https://github.com/ghchinoy/lustrous-lit/pull/2
[#3]: https://github.com/ghchinoy/lustrous-lit/pull/3
[#4]: https://github.com/ghchinoy/lustrous-lit/pull/4
[#5]: https://github.com/ghchinoy/lustrous-lit/pull/5
[#6]: https://github.com/ghchinoy/lustrous-lit/pull/6
[#7]: https://github.com/ghchinoy/lustrous-lit/pull/7
[#8]: https://github.com/ghchinoy/lustrous-lit/pull/8
[#9]: https://github.com/ghchinoy/lustrous-lit/pull/9
[#10]: https://github.com/ghchinoy/lustrous-lit/pull/10
[#11]: https://github.com/ghchinoy/lustrous-lit/pull/11
[#12]: https://github.com/ghchinoy/lustrous-lit/pull/12
[#13]: https://github.com/ghchinoy/lustrous-lit/pull/13
[#14]: https://github.com/ghchinoy/lustrous-lit/pull/14
[#15]: https://github.com/ghchinoy/lustrous-lit/pull/15
[#16]: https://github.com/ghchinoy/lustrous-lit/pull/16
[#17]: https://github.com/ghchinoy/lustrous-lit/pull/17
[#18]: https://github.com/ghchinoy/lustrous-lit/pull/18
[#19]: https://github.com/ghchinoy/lustrous-lit/pull/19
[#20]: https://github.com/ghchinoy/lustrous-lit/pull/20
[#21]: https://github.com/ghchinoy/lustrous-lit/pull/21
[#22]: https://github.com/ghchinoy/lustrous-lit/pull/22
[#23]: https://github.com/ghchinoy/lustrous-lit/pull/23
[#24]: https://github.com/ghchinoy/lustrous-lit/pull/24
[#25]: https://github.com/ghchinoy/lustrous-lit/pull/25
[#26]: https://github.com/ghchinoy/lustrous-lit/pull/26
[#27]: https://github.com/ghchinoy/lustrous-lit/pull/27
[#28]: https://github.com/ghchinoy/lustrous-lit/pull/28
[#29]: https://github.com/ghchinoy/lustrous-lit/pull/29
[#30]: https://github.com/ghchinoy/lustrous-lit/pull/30
[#31]: https://github.com/ghchinoy/lustrous-lit/issues/31
[0.9.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.8.4...v0.9.0
[0.8.4]: https://github.com/ghchinoy/lustrous-lit/compare/v0.8.3...v0.8.4
[0.8.3]: https://github.com/ghchinoy/lustrous-lit/compare/v0.8.2...v0.8.3
[0.8.2]: https://github.com/ghchinoy/lustrous-lit/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.6.1...v0.7.0
[0.6.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ghchinoy/lustrous-lit/releases/tag/v0.1.0
