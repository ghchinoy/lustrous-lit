# `<lustrous-text>`

Typography primitive covering the full Lustrous type scale (`display-*`, `headline-*`, `body-*[-emphasized]`, `lead`, `blockquote`, `callout`, `caption`, `code`, `overline`), semantic `tone`, surface-aware `muted`, `shimmer`, truncation, and ARIA `heading="1"…"6"` (reflecting `role="heading"` and `aria-level` onto the host alongside `ElementInternals`).

```ts
import { lustrousTextShimmer } from "@ghchinoy/lustrous-lit/components/lustrous-text";
```

## Shimmer

Set the boolean `shimmer` attribute on `<lustrous-text>` (or `<lustrous-prose-text>`, which extends it) to sweep an RTL-aware `mask-image` alpha shimmer across active or loading text. The animation and mask are automatically disabled under `prefers-reduced-motion: reduce` and `forced-colors: active`.

```html
<lustrous-text shimmer>Thinking through your request…</lustrous-text>
<lustrous-text shimmer muted variant="body-small">Searching sources…</lustrous-text>
```

For non-`<lustrous-text>` custom elements, include `lustrousTextShimmer` in `static styles` and apply the `.lustrous-text-shimmer` class to the target element.
