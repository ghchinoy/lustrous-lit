# `<lustrous-scrollable-box>`

Scroll container extending `<lustrous-box>` with thin scrollbars, configurable edge scrim fades, and automatic keyboard focusability when content overflows.

- **Scrims:** `scrim` (`"both"` | `"start"` | `"end"` | `"none"`), `scrim-size` (default `36`, scoped per viewport so nested boxes do not inherit), `mobile-scrim-size` (≤768px override), `overflow-edge-threshold` (default `2` px edge tolerance). Vertical scrims are automatically suppressed at `max-height: 480px` while horizontal scrims remain active.
- **Sticky-Start Scrim Suppression:** Set `suppress-start-scrim` on the host, add `data-lustrous-sticky-start` (`LUSTROUS_STICKY_START_ATTR`) to slotted sticky content, or call `notifyStickyStart(element, active)` (dispatches `LUSTROUS_STICKY_START_EVENT` = `"lustrous-sticky-start"`) to suppress the top vertical scrim on the nearest enclosing `<lustrous-scrollable-box>`.
- **Scroll Padding & Direction:** `scroll-padding-top` and `scroll-padding-bottom` accept pixel numbers or CSS lengths/tokens and apply only to the inner viewport. Horizontal scrim direction respects inherited RTL/LTR and explicit host `dir="ltr"` / `dir="rtl"` overrides.
- **Focus Ring:** Enabled by default with an inset offset using `--lustrous-focus-ring-color` whenever the overflowing viewport matches `:focus-visible` (routed to `:host` via `ElementInternals.states` `:state(viewport-focus-visible)` so edge scrims never fade the ring, with `Highlight` under `forced-colors: active`). Set `focus-ring="outset"` (or boolean `focus-ring`) for an outset ring, or `focus-ring="false"` to disable it.
- **Scrollbars & Accessibility:** `scrollbar` (`"hover"` | `"always"` | `"hidden"`), `label` (names the scrolling viewport as a `region`), `scrollElement` getter.
