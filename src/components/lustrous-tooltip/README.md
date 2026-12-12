# `<lustrous-tooltip>`

Brief non-interactive hover and `:focus-visible` tooltip rendered in the browser top layer (`popover="manual"`). Supports `only-when-truncated`, `side="top | bottom | left | right | inline-start | inline-end"`, and BiDi text.

- Preserves existing `aria-describedby` tokens on native triggers by merging and removing only the tooltip's own bubble ID.
- Customize bubble maximum width via `--lustrous-tooltip-max-width` (default `200px`).
