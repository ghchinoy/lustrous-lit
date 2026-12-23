# `<lustrous-video-lightbox>`

Full-screen immersive video player built on `<lustrous-modal scrim="immersive">` with dark chrome, ambient `poster` backdrop, WebVTT `captions-src` and `descriptions-src` track support, WAAPI FLIP `.originRect` container-transform motion (`400ms` enter / `250ms` exit), opt-in `autoplay` (respecting `prefers-reduced-motion: reduce`), `muted` playback, clean `<video>` remount when `src` changes, and automatic `pause()` when closed.

| Attribute / Property | Values | Default |
| :-- | :-- | :-- |
| `src` | Video URL | `""` |
| `poster` | Poster frame & ambient backdrop URL | `undefined` |
| `ambient-cross-origin` | `"" \| "anonymous" \| "use-credentials"` (forwarded to ambient poster `<img>`) | `undefined` |
| `captions-src` | WebVTT captions track URL (`<track kind="captions" default>`) | `undefined` |
| `captions-label` | Accessible track label for `captions-src` | `"Captions"` |
| `captions-srclang` | BCP-47 language code for `captions-src` | `"en"` |
| `descriptions-src` | WebVTT audio descriptions track URL (`<track kind="descriptions">`) | `undefined` |
| `descriptions-label` | Accessible track label for `descriptions-src` | `"Audio descriptions"` |
| `descriptions-srclang` | BCP-47 language code for `descriptions-src` | `"en"` |
| `heading` | Accessible dialog & video title | `"Video preview"` |
| `autoplay` | Boolean (`autoplay` or `autoplay="true"` opts in; suppressed under `prefers-reduced-motion: reduce`; `autoplay="false"` disables) | `false` |
| `muted` | Mutes audio output on the inner `<video>` element | `false` |
| `rounded` | Applies larger `l` (`14px`) corner radius to the stage | `false` |
| `navigation` | Gallery `{ previousLabel, nextLabel, onPrevious?, onNext? }` controls + RTL arrow shortcuts (property) | `undefined` |
| `originRect` | `LightboxOriginRect \| null` from `captureLightboxOriginRect()` for FLIP enter/exit motion (property) | `undefined` |
| `close-label` | Close button accessible name | `getLustrousLabels().close` |
| `open` | Opens the modal lightbox (`aria-modal="true"` only while open) | `false` |

## Events

- `load` — Fired once video metadata or the first frame is ready (`loadedmetadata` / `loadeddata`).
- `error` — Fired if video loading fails.
- `lustrous-close-request` — Cancelable `CustomEvent<{ reason: "escape" | "scrim" | "dismiss" }>`.
- `lustrous-toggle` — `CustomEvent<{ open: boolean }>`.
- `lustrous-open-change-complete` — `CustomEvent<{ open: boolean }>` after enter or exit transitions settle.
