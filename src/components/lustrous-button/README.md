# `<lustrous-button>`

Form-associated action button and link button (`href`).

- **Variants:** `primary` · `accent` (default) · `tonal` · `outline` · `bright` · `on-surface` · `on-surface-variant` · `translucent`
- **Sizes:** `m` (44px, default) · `s` (36px; 44px min touch target at `<= 768px`) · `xs` (28px)
- **Shapes:** `rounded` (default) · `pill`
- **Icons & Disclosure:** `icon`, `trailing-icon`, `expanded`
- **Links:** `href` is sanitized to allow relative URLs and `http:`, `https:`, `mailto:`, `tel:`, and `blob:` (for `download`) schemes; disallowed schemes omit `href`.
- **Accessibility:** Supports `aria-disabled="true"` (visually disabled while keeping keyboard focusability and observable default-prevented clicks) and `aria-description` forwarding via a shadow-local `aria-describedby` span.
