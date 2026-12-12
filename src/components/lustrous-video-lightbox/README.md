# `<lustrous-video-lightbox>`

Full-screen immersive video player built on `<lustrous-modal scrim="immersive">` with dark chrome, ambient `poster` backdrop, WebVTT `captions-src` support, WAAPI FLIP `.originRect` container-transform motion (`400ms` enter / `250ms` exit), clean `<video>` remount when `src` changes, and automatic `pause()` when closed.

| Attribute / Property | Values | Default |
| :-- | :-- | :-- |
| `src` | Video URL | `""` |
| `poster` | Poster frame & ambient backdrop URL | `undefined` |
| `ambient-cross-origin` | `"" \| "anonymous" \| "use-credentials"` (forwarded to ambient poster `<img>`) | `undefined` |
| `captions-src` | WebVTT captions track URL | `undefined` |
| `heading` | Accessible dialog & video title | `"Video preview"` |
| `autoplay` | Boolean (`autoplay="false"` to disable) | `true` |
| `rounded` | Applies larger `l` (`14px`) corner radius to the stage | `false` |
| `navigation` | Gallery `{ previousLabel, nextLabel, onPrevious?, onNext? }` controls + RTL arrow shortcuts (property) | `undefined` |
| `originRect` | `LightboxOriginRect \| null` from `captureLightboxOriginRect()` for FLIP enter/exit motion (property) | `undefined` |
| `close-label` | Close button accessible name | `getLustrousLabels().close` |
| `open` | Opens the modal lightbox (`aria-modal="true"` only while open) | `false` |

## Events

- `load` — Fired once the first video frame is ready (`loadeddata`).
- `error` — Fired if video loading fails.
- `lustrous-close-request` — Cancelable `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>`.
- `lustrous-toggle` — `CustomEvent<{ open: boolean }>`.
- `lustrous-open-change-complete` — `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
