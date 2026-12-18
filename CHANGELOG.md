# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Common Changelog](https://common-changelog.org/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/ghchinoy/lustrous-lit/compare/v0.3.1...HEAD
[0.3.1]: https://github.com/ghchinoy/lustrous-lit/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ghchinoy/lustrous-lit/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ghchinoy/lustrous-lit/releases/tag/v0.1.0
