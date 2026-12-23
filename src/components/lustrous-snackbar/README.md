# `<lustrous-snackbar>`

Top-layer toast notification stack built on `popover="manual"`. Supports `default`, `positive`, `warning`, and `error` variants, optional `40×40` leading decorative thumbnails (`thumbnail: { src }`), action buttons (which default to persistent `duration: 0` and `dismissible: true` per WCAG 2.2 SC 2.2.1), dismiss buttons, timer pause on pointer hover or keyboard focus, focus preservation across stack updates, responsive full-width mobile layout (`<= 768px`), and localized defaults via `getLustrousLabels()`.

```ts
import { showSnack, dismissSnack } from "@ghchinoy/lustrous-lit/components/lustrous-snackbar";

const id = showSnack("Deployment completed", {
  variant: "positive",
  thumbnail: { src: "/assets/preview.png" },
  action: { label: "View logs", onClick: () => openLogs() },
});

dismissSnack(id);
```

## Attributes

| Attribute | Values | Default |
| :-- | :-- | :-- |
| `position` | `bottom-start` · `bottom-end` · `top-start` · `top-end` | `"bottom-start"` |
| `max` | Maximum stacked notifications (set `max="1"` for single-toast replacement) | `3` |
| `label` | Accessible region label | `getLustrousLabels().notifications` |
| `close-label` | Accessible close button label | `getLustrousLabels().close` |

## CSS Custom Properties & Parts

- `--lustrous-snackbar-top-offset` — Top viewport offset for top-anchored stacks (default `0px`).
- `--lustrous-snackbar-bottom-offset` — Bottom viewport offset for bottom-anchored stacks (default `0px`).
- `::part(viewport)` — Top-layer stack container (stamped with `data-lustrous-snackbar-viewport` and `data-position`).
- `::part(snack)` — Individual toast card.
- `::part(thumbnail)` — Optional `40×40` decorative leading thumbnail (auto-hidden on image load error).

> **Operational note:** `<lustrous-snackbar>` defaults to `max="3"` so stacked toasts remain visible simultaneously. For single-notification replacement behavior (where each new toast immediately replaces the active one), set `max="1"` on `<lustrous-snackbar max="1">`.
