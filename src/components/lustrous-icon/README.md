# `<lustrous-icon>`, `renderIcon()`, and `registerLustrousIcons()`

Monochrome vector icons rendered on a 24×24 stroke grid with optically scaled stroke weights (`xs` 16px → `xl` 40px), optional filled artwork for common status/action glyphs, and automatic RTL/inline-end mirroring.

```ts
import "@ghchinoy/lustrous-lit/components/lustrous-icon";
import {
  renderIcon,
  registerLustrousIcons,
  LUSTROUS_FILLED_ICON_NAMES,
  LUSTROUS_INLINE_END_ICONS,
  isInlineEndIcon,
} from "@ghchinoy/lustrous-lit/components/lustrous-icon";
// Register only the core icons your app renders (tree-shakeable):
import { bolt, search, star } from "@ghchinoy/lustrous-lit/icons";
registerLustrousIcons({ bolt, search, star });

// Or opt into the full 303-icon catalog (also done automatically by `@ghchinoy/lustrous-lit`):
// import "@ghchinoy/lustrous-lit/icons/all";
```

> **Tree-shaking note:** Importing `@ghchinoy/lustrous-lit/components/lustrous-icon` alone registers only the default `"bolt"` icon so subpath component bundles exclude ~58 KiB of unused SVG definitions. Use `@ghchinoy/lustrous-lit/icons` (or `@ghchinoy/lustrous-lit/icons/<name>`) with `registerLustrousIcons(...)`, or import `@ghchinoy/lustrous-lit/icons/all` when rendering arbitrary core icon names. Side-effect-free helpers are also available from `@ghchinoy/lustrous-lit/icons/runtime`.

## Attributes

| Attribute | Values | Default |
| :-- | :-- | :-- |
| `name` | Core icon name or registered custom icon name | `"bolt"` |
| `size` | `xs` (16) · `s` (20) · `m` (24) · `l` (32) · `xl` (40) | `"s"` |
| `filled` | boolean (renders filled SVG for icons in `LUSTROUS_FILLED_ICON_NAMES`, falling back to stroked paths otherwise) | `false` |
| `tone` | `default` · `primary` · `tertiary` · `positive` · `warning` · `error` | inherits |
| `muted` | boolean (`--lustrous-text-muted`) | `false` |
| `label` | Accessible name (`role="img"` when set; `aria-hidden="true"` when empty) | `""` |

## RTL & Inline-End Mirroring

- `LUSTROUS_DIRECTIONAL_ICONS` (including `arrowForward`, `arrowBack`, `backspace`, `chevronLeft`, `chevronRight`, `formatListBulleted`, `sideNav`, `send`, `undo`, `redo`) receive `.lustrous-icon-directional` and mirror horizontally in `dir="rtl"`. `formatListNumbered` stays unmirrored.
- `LUSTROUS_INLINE_END_ICONS` (`collapseEnd`) receive `.lustrous-icon-inline-end` (checkable via `isInlineEndIcon(name)`) and mirror horizontally in LTR while remaining unmirrored in RTL.

## Registering Custom Icons

Applications can register domain-specific icons once at startup and reference them anywhere `<lustrous-icon>` or `icon="..."` is accepted:

```ts
import { svg } from "lit";
import { registerLustrousIcons } from "@ghchinoy/lustrous-lit/components/lustrous-icon";

registerLustrousIcons({
  webhook: {
    paths: svg`<circle cx="12" cy="6" r="3" /><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" />`,
  },
});
```
