# `<lustrous-menu>`

Top-layer data-driven dropdown, context, and overflow menu with nested submenus, mobile (`<= 768px`) in-place submenu drill-down, compact and responsive row densities (with shadow-crossing `data-menu-density` inheritance), frosted glass platter surfaces (`surface="glass"` and shadow-crossing `data-menu-surface` inheritance), cancelable `lustrous-open-change`, detached menu focus/Tab semantics, `.companionElement` toolbar pairing, WAI-ARIA keyboard navigation, RTL submenu mirroring, `align-offset`, `collision-avoidance`, `max-height` (`number | "available"`), `width` (`number | "max-content"`), `min-width`, custom `.anchor`, `.returnFocus`, `return-focus-on-escape`, `open-on-hover`, and item/truncation tooltips via `<lustrous-tooltip>`.

```ts
html`
  <lustrous-menu
    label="Document actions"
    .items=${[
      { type: "header", label: "Edit" },
      { type: "action", label: "Duplicate", icon: "copy", shortcut: "⌘D" },
      { type: "divider" },
      { type: "action", label: "Delete", icon: "delete", destructive: true },
    ]}
  >
    <lustrous-button slot="trigger" variant="tonal" trailing-icon="chevronDown">Actions</lustrous-button>
  </lustrous-menu>
`;
```

## Attributes & Properties

| Name | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| `items` | `LustrousMenuItem[]` | `[]` | Menu item definitions (`action`, `link`, `selection`, `toggle`, `submenu`, `header`, `section`, `divider`; property only). |
| `open` | `boolean` | `false` | Opens or closes the root menu (reflected). |
| `side` | `FloatingSide` | `"bottom"` | Placement edge relative to `.anchor` or the trigger (`top`, `bottom`, `left`, `right`, `inline-start`, `inline-end`). |
| `align` | `FloatingAlign` | `"start"` | Cross-axis alignment (`start`, `center`, `end`). |
| `offset` | `number` | `4` | Gap from the trigger or anchor in pixels. |
| `align-offset` | `number` | `0` | Reflected RTL-aware alignment-axis offset in pixels; with `align="end"`, negative values shift outward past the inline-end edge. |
| `collision-avoidance` | `"flip" \| "none" \| FloatingCollisionAvoidance` | `"flip"` | Controls viewport-edge flipping and clamping (`"flip"` or `"none"` via attribute; also accepts a `FloatingCollisionAvoidance` object property). |
| `density` | `"responsive" \| "compact"` | inherited, or `"responsive"` | Row density for this menu and nested submenus. `compact` pins rows to `32px` height using `--lustrous-menu-compact-*` tokens across desktop and mobile and keeps hover truncation tooltips active at `<= 768px`. When unset, inherits the nearest ancestor's `data-menu-density` attribute across Shadow DOM boundaries. |
| `surface` | `"default" \| "glass"` | inherited, or `"default"` | Surface material for this menu and nested submenus. `glass` renders a translucent frosted Mineral Slate platter using `--lustrous-platter-*` tokens (falling back to opaque `--lustrous-color-surface-bright` under `prefers-reduced-transparency: reduce` and `Canvas` / `CanvasText` under `forced-colors: active`). When unset, inherits the nearest ancestor's `data-menu-surface` attribute across Shadow DOM boundaries. |
| `max-height` | `number \| "available"` | `320` | Maximum height in pixels or `"available"` viewport height. |
| `width` | `number \| "max-content"` | `240` | Root menu width in pixels or `"max-content"`. |
| `min-width` | `number` | `240` | Reflected minimum width in pixels when `width="max-content"`, bounded by available viewport width. |
| `anchor` | `Element \| null` | `undefined` | Custom positioning anchor element (property only). Without a slotted `trigger`, renders a detached menu. |
| `returnFocus` | `HTMLElement \| boolean \| null` | `undefined` | Explicit element focused when closing via item selection or `hide()`, and on Escape when `return-focus-on-escape` is set (property only). On detached menus, also honored on non-item, non-Tab closes (pass `false` to suppress anchor focus return). |
| `return-focus-on-escape` | `boolean` | `false` | Reflected boolean; also focuses `.returnFocus` when closing via Escape (including from inside `.companionElement`). Outside clicks keep default focus behavior. |
| `companionElement` | `HTMLElement \| null` | `null` | Companion floating container (such as a reaction toolbar paired with the menu) kept open on pointer/focus interaction and bridged into trap-free `Tab` / `Shift+Tab` traversal after menu items (property only). |
| `initial-focus-target` | `"popup" \| "first" \| "last"` | `"popup"` | Reflected initial focus target for detached menus (`.anchor` without a slotted `trigger`). Triggered menus always focus the first (or last, on `ArrowUp`) item. |
| `label` | `string` | trigger text / `"Menu"` | Accessible name of the root menu panel. |
| `open-on-hover` | `boolean` | `false` | Opens when the pointer rests on the trigger (first pointer click absorbed while preserving hover-leave dismiss; second click or keyboard closes). |
| `hover-open-delay` | `number` | `100` | Delay in ms before hover opens the menu. |
| `hover-close-delay` | `number` | `0` | Delay in ms before hover leave closes the menu (plus a 150ms bridge grace period). |

## Item Types

Every interactive item supports `label`, `ariaLabel`, `id`, `description`, `descriptionMaxLines` (`1 | 2 | 3 | "none"`), `badge`, `badgeTone` (`"neutral"` default or `"accent"` for `accent-container` fill with `on-surface` foreground), `background` (`LustrousBackground`), `icon`, `reserveLeadingSpace`, `trailingIcon`, `trailingIconVisibility` (`"always" | "interaction"`), `trailingContent`, `shortcut` (except `submenu`), `disabled`, and `tooltip`.

| `type` | Extra fields | Role / behavior |
| :-- | :-- | :-- |
| `action` | `onClick`, `destructive`, `ariaHasPopup`, `closeOnClick` (default `true`) | `menuitem`; closes the menu unless `closeOnClick: false`. |
| `link` | `href`, `target`, `rel`, `onClick`, `closeOnClick` (default `true`), `active`, `ariaCurrent` | `<a role="menuitem">`; active when `active` is `true` or when `active` is omitted and `ariaCurrent === "page"` (emits `ariaCurrent ?? "page"`). `href` is sanitized to relative URLs and `http:`, `https:`, `mailto:`, `tel:`, and `blob:` schemes. Disabled links drop `href`, are inactive, and skip `onClick`. |
| `selection` | `selectionType: "single" \| "multi"`, `selected`, `onSelect(next, id)` | `menuitemradio` / `menuitemcheckbox`; single closes, multi stays open. |
| `toggle` | `control: "switch" \| "checkbox"`, `checked`, `partial`, `closeOnClick` (default `false`), `onChange(next, id)` | `menuitemcheckbox` (`mixed` when partial); switch rows render `<lustrous-switch size="s" decorative>` and add a forced-colors selected outline when checked with an explicit `background`. |
| `submenu` | `items`, `defaultOpen`, `onOpenChange(open)` | Desktop (`> 768px`) flyout or mobile (`<= 768px`) in-place drill-down with localized back header (`getLustrousLabels().backToMainMenu`). `onOpenChange` and `lustrous-submenu-open-change` fire deduplicated on interactive transitions (deepest-first with error isolation on interactive root dismissal; no synthetic `false` on controlled `open = false`, disconnect, item removal, or viewport resize). |
| `header` | `label` | Labels the following item group (`role="group"`). |
| `section` | `label?`, `items` | Explicit `role="group"` container. |
| `divider` | — | `role="separator"`; ends a header group. |

## Slots, Methods, Events & CSS Parts

- **Slots:** `trigger` (wired with `aria-haspopup="menu"` and `aria-expanded`).
- **Methods:** `show()`, `hide()`.
- **Events:**
  - `lustrous-open-change` — Cancelable `CustomEvent<{ open: boolean; reason: LustrousMenuOpenChangeReason; sourceEvent?: Event }>` dispatched before `open` mutates (`"trigger-press"`, `"trigger-hover"`, `"outside-press"`, `"escape-key"`, `"item-press"`, `"focus-out"`, `"sibling-open"`, `"anchor-hidden"`, `"imperative"`). Detached menus ignore `"sibling-open"`.
  - `lustrous-submenu-open-change` — `CustomEvent<{ id?: string; label: string; open: boolean }>` fired deduplicated on interactive desktop flyout and mobile drill-down transitions.
  - `lustrous-select` — `CustomEvent<{ item: LustrousMenuItem; id?: string; value?: boolean }>`.
  - `lustrous-toggle` — Non-cancelable `CustomEvent<{ open: boolean }>` dispatched after `open` commits.
- **CSS Parts:** `menu`, `item`, `back-button`.
