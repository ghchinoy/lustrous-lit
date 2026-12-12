# `lustrous-lightbox` (Shared Base)

Internal base class (`LustrousLightboxBase`) and WAAPI FLIP motion helpers shared by `<lustrous-photo-lightbox>` and `<lustrous-video-lightbox>`.

## Exports

- `LustrousLightboxBase` — Extends `LustrousModal` with forced dark chrome, immersive blurred scrim, ambient backdrop layer, loading skeleton, missing-media fallback, gallery navigation controls with RTL-aware arrow shortcuts, `size="s"` back button, `.originRect` FLIP enter (`400ms`) / reverse exit (`250ms`) animations, `inert` exit handling, and `lustrous-open-change-complete`.
- `captureLightboxOriginRect(element)` — Captures viewport-relative `{ left, top, width, height }` bounds from a trigger thumbnail (`null` in SSR or for zero-area elements).
- Types: `LightboxOriginRect`, `LustrousLightboxOriginRect`, `LustrousLightboxCrossOrigin`, `LustrousLightboxNavigation`, `LightboxNavigation`.
