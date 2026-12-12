# `<lustrous-sidebar>`

Collapsible application navigation shell (`272px` expanded ↔ `56px` collapsed) and mobile `<lustrous-sidebar-drawer>`.

```html
<lustrous-sidebar label="Workspace navigation">
  <lustrous-sidebar-header label="Studio">
    <lustrous-icon slot="logo" name="layers" size="m"></lustrous-icon>
    <lustrous-sidebar-icon-button slot="actions" icon="search" muted aria-label="Search"></lustrous-sidebar-icon-button>
  </lustrous-sidebar-header>
  <lustrous-sidebar-nav>
    <lustrous-sidebar-group label="Primary">
      <lustrous-sidebar-item icon="home" label="Overview" active></lustrous-sidebar-item>
    </lustrous-sidebar-group>
    <lustrous-sidebar-scroll-area>
      <lustrous-sidebar-section heading="Recent projects" collapsible>
        <lustrous-sidebar-item icon="folder" label="Q4 Architecture" pinned badge></lustrous-sidebar-item>
      </lustrous-sidebar-section>
    </lustrous-sidebar-scroll-area>
  </lustrous-sidebar-nav>
  <lustrous-sidebar-footer>
    <lustrous-sidebar-item icon="settings" label="Settings"></lustrous-sidebar-item>
  </lustrous-sidebar-footer>
</lustrous-sidebar>
```

## Elements

- `<lustrous-sidebar>` — Root navigation shell (`as="aside | div"`, `collapsed`, `density="default | compact-panel | mobile"`, `surface-tone="surface | surface-bright"`, `width`, `collapsed-width`, `label`; exposes a `complementary` landmark when `as="aside"` and clears landmark semantics when `as="div"`; fires cancelable `lustrous-change` `{ collapsed }`).
- `<lustrous-sidebar-collapse>` — Vertical `1fr ↔ 0fr` grid collapse wrapper (`visible-when="expanded | collapsed"`) that reclaims child height and margins, sets `inert` and `aria-hidden="true"` when hidden, and respects `prefers-reduced-motion`.
- `<lustrous-sidebar-icon-button>` — Circular icon-only button extending `LustrousButtonBase` (`icon`, `variant="on-surface | on-surface-variant | tonal"`, `muted`, `badge`, required `aria-label`) that adapts across collapsed (`32×32px`), desktop & `compact-panel` (`36×36px`), and expanded mobile (`48×48px`) geometries.
- `<lustrous-sidebar-group>` — Flex-column grouping container rendering `<nav aria-label="...">` when `label` is non-blank and `<div>` otherwise.
- `<lustrous-sidebar-header>` — 56px brand bar (`52px` in `compact-panel`, `48px` on mobile; `label`, `logo-href`, `logo-label`, `hide-logo`, `dismiss-variant="trailing-close | leading-back | leading-menu"`, `collapse-label`, `expand-label`, `slot="logo"`, `slot="actions"`, readonly `.anchorElement`).
- `<lustrous-sidebar-nav>` — Semantic `<nav>` container (`label`).
- `<lustrous-sidebar-scroll-area>` — Scrollable list wrapper (`scrim-size="16"`) that resets on collapse and suppresses its top edge scrim when a descendant section renders a sticky replacement header.
- `<lustrous-sidebar-section>` — Titled or `collapsible` disclosure group (`heading`, `expanded`, `toggle-label`, `sticky-header-replacement`, `slot="action"`, `slot="header-replacement"`) wrapped in `1fr ↔ 0fr` collapse with non-landmark `<div class="section-header">` heading markup.
- `<lustrous-sidebar-item>` — Navigation row supporting `as="button | div"`, `slot="leading"`, tri-state `pressed` (`aria-pressed`), status `badge` (`"unread" | "needs-input" | "in-progress"`, with collapsed corner unread dot), `pill-badge` / `slot="badge"` (`badge-placement="trailing | inline"`, `badge-size`, `badge-variant`), `pending` / `has-pending-icon` shimmer states, inline rename (`editing`, `default-edit-value`, `max-edit-length`, `edit-input-label`, `lustrous-edit-commit`, `lustrous-edit-cancel`), `pinned`, lazy-mounted detached `.actions` overflow `<lustrous-menu>` (`lustrous-actions-open-change`), nested flyout `.items` `<lustrous-menu max-height="available">` (`lustrous-items-open-change`), and collapsed/truncation `<lustrous-tooltip>`.
- `<lustrous-sidebar-message>` — Empty/error status block wrapped in `1fr ↔ 0fr` collapse, isolating plain-string `heading` and `description` inside `<bdi>` elements with optional polite `announcement`.
- `<lustrous-sidebar-footer>` — Bottom-docked item stack.
- `<lustrous-sidebar-drawer>` — Slide-in modal drawer extending `<lustrous-modal>` for viewports below `960px` (`dialog-role`, `returnFocus = false`, `data-lustrous-sidebar-drawer=""`, `data-lustrous-prose-direction-reset=""`, LTR/RTL enter & exit motion, and `lustrous-open-change-complete`).
