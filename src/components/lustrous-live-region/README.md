# `<lustrous-live-region>`

Always-mounted visually hidden polite live region for screen-reader announcements.

```ts
import "@ghchinoy/lustrous-lit/components/lustrous-live-region";
```

`<lustrous-live-region>` renders empty first and commits non-empty trimmed text after a `100ms` delay so VoiceOver and other assistive technologies register the region before content mutates (and do not drop updates issued in the same frame as focus changes). Empty messages clear synchronously, and changing `announcement-key` forces an empty-commit gap so identical consecutive messages re-announce.

## Attributes & properties

| Attribute | Property | Type | Default | Description |
| :-- | :-- | :-- | :-- | :-- |
| `message` | `message` | `string` | `""` | Text to announce (trimmed). Empty or whitespace-only clears the region immediately. |
| `announcement-key` | `announcementKey` | `string` | `""` | Identifies a distinct announcement occurrence; changing it forces an empty-commit gap before re-announcing even when `message` is unchanged. |
| `clear-after-ms` | `clearAfterMs` | `number \| undefined` | `undefined` | Optional delay in milliseconds after announcing before clearing the region and firing `lustrous-clear`, so browsing screen-reader users do not later read stale text. |
| `region-role` | `regionRole` | `"status" \| ""` | `""` | Optional ARIA role on the inner live-region `<span>`. Set `"status"` for ongoing progress or thinking indicators; leave empty for one-shot polite notices. Named `region-role` to avoid shadowing `HTMLElement.role`. |

## Events

| Event | Detail | Description |
| :-- | :-- | :-- |
| `lustrous-clear` | `void` | Fired (bubbling and composed) when `clear-after-ms` automatically clears the region, so callers can clear their own `message` state in lockstep. |

## CSS parts

- `region` — the visually hidden `aria-live="polite" aria-atomic="true"` `<span>`.

## Usage

```html
<!-- Continuous status updates (thinking/progress) -->
<lustrous-live-region region-role="status" message="Searching sources…"></lustrous-live-region>

<!-- Distinct one-shot announcements that may repeat the same text -->
<lustrous-live-region
  announcement-key="2"
  clear-after-ms="4000"
  message="Reply received"
></lustrous-live-region>
```

## Guidelines

- **Keep `<lustrous-live-region>` mounted before updates happen** (outside conditional branches, portals that detach/reattach, or `display: none` / `inert` containers) so VoiceOver and other screen readers observe the empty region first.
- **Pass `announcement-key`** whenever consecutive announcements can share identical text (for example, `"Reply received"` after two turns in a row).
- **Pair `clear-after-ms` with a `lustrous-clear` listener** for one-shot completion notices so callers clear their own `message` state in lockstep and reconnects cannot replay stale text.
- **Use `region-role="status"`** for ongoing status indicators; omit it when a polite notice is distinct from a status indicator.
