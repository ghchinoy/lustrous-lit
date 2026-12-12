# `<lustrous-photo-lightbox>`

Full-screen immersive photo preview built on `<lustrous-modal scrim="immersive">` with dark chrome, ambient blurred backdrop, WAAPI FLIP `.originRect` container-transform motion (`400ms` enter / `250ms` exit), CORS forwarding (`cross-origin` / `ambient-cross-origin`), `slot="trigger"`, `slot="actions"`, and localized `close-label` via `getLustrousLabels().close`.

| Attribute / Property | Values | Default |
| :-- | :-- | :-- |
| `src` | Image URL | `""` |
| `ambient-src` | Custom ambient backdrop URL (gated behind `loaded && !failed`) | `src` |
| `cross-origin` | `"" \| "anonymous" \| "use-credentials"` (forwarded to stage `<img>`, and ambient backdrop when `ambient-src` is omitted) | `undefined` |
| `ambient-cross-origin` | `"" \| "anonymous" \| "use-credentials"` (forwarded to ambient backdrop `<img>`) | `undefined` |
| `heading` | Accessible dialog & image title | `"Image preview"` |
| `rounded` | Applies larger `l` (`14px`) corner radius to the stage | `false` |
| `navigation` | Gallery `{ previousLabel, nextLabel, onPrevious?, onNext? }` controls + RTL arrow shortcuts (property) | `undefined` |
| `originRect` | `LightboxOriginRect \| null` from `captureLightboxOriginRect()` for FLIP enter/exit motion (property) | `undefined` |
| `close-label` | Close button accessible name | `getLustrousLabels().close` |
| `open` | Opens the modal lightbox (`aria-modal="true"` only while open) | `false` |

## Events

- `load` — Fired once the image finishes loading.
- `error` — Fired if the image fails to load.
- `lustrous-close-request` — Cancelable `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>`.
- `lustrous-toggle` — `CustomEvent<{ open: boolean }>`.
- `lustrous-open-change-complete` — `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
