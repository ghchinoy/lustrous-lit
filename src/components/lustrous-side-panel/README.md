# `<lustrous-side-panel>`

Persistent complementary panel supporting desktop `split` card framing and mobile `takeover` full-area presentation. Renders an `<aside aria-label>` landmark by default or a `<div>` (`root-tag="div"`) with an optional `panel-role`, coordinates Escape dismissal via `LustrousShortcutScopeController`, yields to active non-exiting modal dialogs, announces non-focused opens politely, and restores focus when closed or unmounted.

```html
<lustrous-side-panel open label="Inspector" focus-on-open>
  <lustrous-flex slot="header" justify="between" align="center" padding="l">
    <lustrous-text variant="headline-small" heading="2">Inspector</lustrous-text>
    <lustrous-icon-button icon="close" size="s" aria-label="Close inspector"></lustrous-icon-button>
  </lustrous-flex>
  <lustrous-box padding="l">Panel details…</lustrous-box>
</lustrous-side-panel>
```

## Attributes & Properties

| Name | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| `open` | `boolean` | `false` | Shows or hides the panel. |
| `root-tag` | `"aside" \| "div"` | `"aside"` | Root container tag (`part="aside panel"`). Unroled `div` omits `aria-label`. |
| `panel-role` | `"complementary" \| "main" \| "region"` | `undefined` | Optional landmark role when `root-tag="div"` (ignored on `aside`). |
| `presentation` | `"split" \| "takeover"` | `"split"` | Framed side card (`split`) or edge-to-edge surface (`takeover`). |
| `side` | `"inline-end" \| "inline-start"` | `"inline-end"` | Logical edge used for lateral entrance animation. |
| `label` | `string` | `""` | Accessible name of `<aside>` (or roled `div`) and default polite announcement. |
| `announcement` | `string` | `undefined` | Polite live-region text announced when opened without focus transfer. |
| `focus-on-open` | `boolean` | `false` (`split`), `true` (`takeover`) | Moves focus to the panel root when opened. Defaults to `true` in `takeover` mode (`focus-on-open="false"` to opt out). |
| `close-on-escape` | `boolean` | `true` | Whether pressing Escape fires `lustrous-close-request` (`close-on-escape="false"` to disable). |
| `border` | `boolean` | `true` | Draws a `1px` card border in `split` mode (`border="false"` to disable). |
| `shadow` | `"" \| "1" \| "2"` | `undefined` | Optional card elevation in `split` mode. |
| `margin` | `LustrousPaddingValue` | `"m"` | Outer spacing around the card in `split` mode. |
| `border-radius` | `LustrousRadiusToken` | `"2xl"` | Corner radius token of the card in `split` mode (ignored in `takeover`). |
| `scrollable` | `boolean` | `true` | Wraps body content in `<lustrous-scrollable-box>`. |
| `scrim` | `"both" \| "start" \| "end" \| "none"` | `"both"` | Scroll edge fades when `scrollable` is enabled. |
| `returnFocus` | `HTMLElement \| null` | `undefined` | Element focused when the panel closes (property only). |

## Events

- `lustrous-close-request` — Cancelable `CustomEvent<{ reason: "escape" }>`. Set `open = false` in your handler to close.
