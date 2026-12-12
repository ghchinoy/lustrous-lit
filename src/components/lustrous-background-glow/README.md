# `<lustrous-background-glow>`

An ambient, decorative glow for zero-state and landing views. It adapts automatically across light and dark Mineral Slate themes.

```ts
import "@ghchinoy/lustrous-lit/components/lustrous-background-glow";
```

```html
<lustrous-box position="relative" height="480" overflow="hidden" background="surface">
  <lustrous-background-glow></lustrous-background-glow>
  <lustrous-flex position="relative" direction="column" align="center" justify="center" height="full" gap="s">
    <lustrous-text variant="display-small" heading="1">Hello, Sam</lustrous-text>
    <lustrous-text muted>How can I help today?</lustrous-text>
  </lustrous-flex>
</lustrous-box>
```

| Attribute | Values | Default |
| :-- | :-- | :-- |
| `variant` | `radial`: a blurred capsule (max 794×300px) just below center on desktop, a bottom-anchored wash on mobile (≤768px) · `linear`: a full-bleed 45° wash · `masked`: two-frame SVG mask (`body` + `50%` `bloom` layers) | `"radial"` |
| `tint` | `accent` (`surface-accent` / `accent`) · `tertiary` (Mineral Teal `--lustrous-color-tertiary-container` + `--lustrous-color-tertiary` dual-color gradient) · `neutral` (`outline-variant`) | `"accent"` |
| `animated` | `"false"` skips the 1s entrance (scale + fade; fade only on mobile and `linear`) | `true` |

The glow is `position: absolute` with `inset: 0`, so put it first inside a `position: relative` container and give your content `position: relative` so it sits above. It sets `aria-hidden="true"`, disables pointer events, respects `prefers-reduced-motion: reduce`, and hides cleanly (`display: none`) under `forced-colors: active`.
