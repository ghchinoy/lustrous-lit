# `<lustrous-elicitation>`

Suggestion prompts and choice cards with an optional `headline-small` heading.

```ts
import "@ghchinoy/lustrous-lit/components/lustrous-elicitation";
```

```ts
html`<lustrous-elicitation
  variant="binary"
  heading="Which tone fits best?"
  .items=${[{ label: "Formal" }, { label: "Friendly" }]}
  @lustrous-select=${(e: LustrousElicitationSelectEvent) => this.pick(e.detail.index)}
></lustrous-elicitation>`;
```

## Attributes & Properties

| Name | Type | Default | Description |
| :-- | :-- | :-- | :-- |
| `variant` | `"single" \| "binary" \| "multiple"` | `"single"` | Layout mode: end-aligned tonal button (`single`), two-column cards (`binary`), or three-column cards (`multiple`; single-column row layout on mobile `<= 768px`). |
| `heading` | `string` | `""` | Optional prompt question rendered as an `<h3>` (`headline-small`). |
| `items` | `LustrousElicitationItem[]` | `[]` | `{ label: string; icon?: LustrousIconName }[]` for `binary` and `multiple` (property only). |
| `button-text` | `string` | `""` | Label for the `single` tonal button. |
| `button-icon` | `LustrousIconName` | `"arrowForward"` | Leading icon for the `single` tonal button. |
| `item-icon` | `LustrousIconName` | `"arrowForward"` | Default trailing 20px icon for choice cards when `item.icon` is omitted. |

## Events

- `lustrous-select` — `CustomEvent<{ index: number; item: LustrousElicitationItem }>` when a card is activated (`LustrousElicitationSelectEvent`; note that global `HTMLElementEventMap["lustrous-select"]` belongs to `lustrous-menu`, so cast or type the listener accordingly).
- `lustrous-action` — `CustomEvent<{ action: "primary" }>` (`LustrousElicitationActionEvent`) when the `single` button is clicked.

## CSS Parts

- `card` — Each choice `<button>` card.

## Visual & Accessibility Notes

- Choice cards use `surface-dim`, `--lustrous-radius-xl`, `--lustrous-space-l` padding, and `body-medium` labels with a trailing 20px icon.
- On mobile (`<= 768px`), `multiple` cards switch to a single-column horizontal row layout with the icon centered vertically.
- In `forced-colors: active` mode, cards render a `1px solid ButtonBorder` border that switches to `Highlight` on `:hover` and `:focus-visible`.
- Prose direction is estimated for `heading` and each card label, isolating technical LTR tokens inside `<bdi dir="ltr">` when rendered in RTL prose.
