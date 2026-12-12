# `<lustrous-modal>`

Low-level modal container built on native `<dialog>.showModal()`. Makes background content inert, locks page scroll, plays enter/exit scale and scrim fade motion (`150ms` / `100ms`, or fade-only with `full-screen`), handles Escape/scrim dismissal via cancelable `lustrous-close-request`, ignores Escape already consumed (`event.defaultPrevented`) by nested popups, emits `lustrous-open-change-complete`, and restores focus on close.

## Attributes & Properties

| Name | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| `open` | `boolean` | `false` | Controls modal open state (`aria-modal="true"` is emitted only while `open`). |
| `label` | `string` | `""` | Accessible name applied to the native `<dialog>`. |
| `padding` | `LustrousPaddingValue` | `"m"` | Viewport padding around the modal surface (`"0"` by default when `full-screen` is set). |
| `full-screen` | `boolean` | `false` | Edge-to-edge full-screen presentation with fade-only enter/exit motion. |
| `dialog-role` | `"dialog" \| "alertdialog"` | `"dialog"` | ARIA role applied to the inner native `<dialog>`. |
| `scrim` | `"default" \| "immersive"` | `"default"` | Backdrop scrim tone. |
| `scrim-blur` | `boolean` | `false` | Blurs the page behind the scrim (automatically disabled under `prefers-reduced-transparency: reduce`). |
| `keep-mounted` | `boolean` | `false` | Reflected flag keeping slotted light-DOM children mounted while hidden (`display: none`). |
| `returnFocus` / `finalFocus` | `LustrousModalFinalFocus` | `undefined` | Element, boolean (`false` suppresses restoration), `null`, or lazy callback focused when closing completes (property only). |
| `initialFocus` | `HTMLElement \| (() => HTMLElement \| null \| undefined) \| null` | `undefined` | Element or resolver focused on open (property only). |

## Slots

- Default slot — Modal surface content.
- `trigger` — Optional element that opens the modal on click.

## Events

- `lustrous-close-request` — Cancelable `CustomEvent<{ reason: "escape" | "scrim" }>`.
- `lustrous-toggle` — `CustomEvent<{ open: boolean }>` when `open` transitions.
- `lustrous-open-change-complete` — `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
