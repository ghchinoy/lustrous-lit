# `<lustrous-banner>`

Informational, promotional, or semantic status banner rendered as a named `<section>` region (`heading` or `getLustrousLabels().notificationBanner`).

- **Variants:** `overlay` (default, elevated `surface-bright`) · `inline` (`surface-dim`) · `info` · `positive` · `warning` · `error`
- **Layout:** `layout="auto" | "row" | "column"`, `mobile-layout="column"` (stacks row banners at `<= 768px`), and `row-alignment="center" | "edges"`, with automatic action wrapping in column and stacked mobile layouts
- **Heading Element:** `title-as="h2" | "h3" | "h4" | "p" | "div"` (falls back to `<div role="heading" aria-level>` using `heading-level`)
- **Media:** `slot="leading-media"` (custom content, taking precedence), `image-url` (`image-size`, `image-alt`, `image-border-radius`), or `icon`, placed `separate` or `inline-title`
- **Actions & Dismissal:** `primary-action` / `secondary-action` (`lustrous-action`) with `primary-action-variant` / `secondary-action-variant` and `primary-action-description` / `secondary-action-description` (forwarded via `aria-description`), `clickable` (`<button part="surface">` firing `lustrous-click`), and `dismissible` (`lustrous-close-request` with `{ reason: "dismiss" }`)
