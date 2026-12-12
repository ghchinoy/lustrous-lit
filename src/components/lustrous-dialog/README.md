# `<lustrous-dialog>`

Inline or `modal` dialog card built on `<lustrous-modal>`. Supports `s` (`320px`), `m` (`420px`), and `l` (`560px`) sizes, optional `heading` / `slot="heading"` (with automatic BiDi isolation via `<lustrous-prose-direction-scope>`), optional `slot="header-banner"` lockup above the title row, optional `dismissible` header close button (`close-label` defaulting to `getLustrousLabels().close`), scrolling body, and built-in or slotted actions.

```html
<lustrous-dialog
  modal
  dismissible
  heading="Delete project?"
  primary-action="Delete"
  secondary-action="Cancel"
>
  <lustrous-button slot="trigger" variant="tonal" icon="delete">Delete project</lustrous-button>
  Deleting this project permanently removes all associated snapshots and deployment keys.
</lustrous-dialog>
```

## Attributes & Properties

| Name | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| `heading` | `string` | `""` | Optional dialog title; when `heading`, `slot="heading"`, `slot="header-banner"`, and `dismissible` are all absent, the header is omitted. |
| `label` | `string` | `""` | Fallback accessible label when `heading` is omitted (`aria-label` is also observed). |
| `size` | `"s" \| "m" \| "l"` | `"m"` | Card width preset (`320px` / `420px` / `560px`). |
| `dialog-role` | `"dialog" \| "alertdialog"` | `"dialog"` | ARIA role applied to the inline card or forwarded to the inner modal `<dialog>`. |
| `modal` | `boolean` | `false` | Renders inside `<lustrous-modal>` instead of inline. |
| `mobile-drawer` | `boolean` | `false` | Renders modal dialogs inside `<lustrous-bottom-sheet default-snap-point="1">` at `<= 768px`. |
| `scrim-blur` | `boolean` | `false` | Blurs the modal backdrop scrim (disabled under `prefers-reduced-transparency: reduce`). |
| `focus-heading` | `boolean` | `false` | Makes the `<h2>` heading focusable (`tabindex="-1"`) and focuses it on open. |
| `open` | `boolean` | `false` | Controls modal open state. |
| `dismissible` | `boolean` | `false` | Shows a header close icon button. |
| `close-label` | `string` | `getLustrousLabels().close` | Accessible name of the header close button. |
| `close-disabled` | `boolean` | `false` | Disables the header close button. |
| `primary-action` | `string` | `""` | Primary action button label. |
| `secondary-action` | `string` | `""` | Secondary action button label. |
| `primary-disabled` | `boolean` | `false` | Disables the primary action button. |
| `secondary-disabled` | `boolean` | `false` | Disables the secondary action button. |
| `primary-aria-disabled` | `boolean` | `false` | Marks the primary action button `aria-disabled="true"` (stays focusable, emits `lustrous-action` without auto-closing). |
| `secondary-aria-disabled` | `boolean` | `false` | Marks the secondary action button `aria-disabled="true"` (stays focusable, emits `lustrous-action` without auto-closing). |
| `returnFocus` / `finalFocus` | `LustrousModalFinalFocus` | `undefined` | Focus target or resolver forwarded to the inner modal/bottom-sheet (property only). |
| `initialFocus` | `HTMLElement \| (() => HTMLElement \| null \| undefined) \| null` | `undefined` | Element or resolver focused on modal open (property only). |

## Slots

- Default slot — Scrolling dialog body content.
- `header-banner` — Optional visual lockup or banner rendered above the `<h2>` title row (`part="header-banner"`, `gap: var(--lustrous-space-m)`) in both modal card and `mobile-drawer` layouts.
- `heading` — Optional rich or prose heading content isolated inside `<lustrous-prose-direction-scope>`.
- `actions` — Custom action buttons replacing built-in action buttons.
- `trigger` — Trigger element that opens the modal dialog on click.

## Events

- `lustrous-action` — Cancelable `CustomEvent<{ action: "primary" | "secondary" }>`.
- `lustrous-close-request` — Cancelable `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>`.
- `lustrous-toggle` — `CustomEvent<{ open: boolean }>` (when `modal` is enabled).
- `lustrous-open-change-complete` — `CustomEvent<{ open: boolean }>` after modal enter or exit transitions settle.
