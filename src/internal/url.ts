const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:", "blob:"]);

/** Matches ASCII C0 control characters (U+0000–U+001F) and DEL (U+007F). */
const ASCII_CONTROL_CHARS = /[\u0000-\u001F\u007F]+/g;

/** Rejects protocol-relative (`//`) and backslash-disguised authority prefixes (`\\`, `/\`, `\/`). */
const PROTOCOL_RELATIVE_PREFIX = /^[\\/]{2}/;

/** Fixed dummy origin for SSR-safe URL parsing without depending on `window.location`. */
const DUMMY_BASE_URL = "https://lustrous.invalid";

/**
 * Validates and normalizes an untrusted URL string for `<a href>` bindings.
 *
 * Strips ASCII control characters and surrounding whitespace before checking the URL scheme.
 * Allows relative URLs (root-relative `/...`, dot-relative `./...` & `../...`, query `?...`,
 * fragment `#...`, and schemeless path segments) and explicitly allowlists `http:`, `https:`,
 * `mailto:`, `tel:`, and `blob:` (for client-side `download` object URLs).
 *
 * Returns `undefined` for empty, malformed, protocol-relative, or disallowed-scheme URLs
 * (such as `javascript:`, `vbscript:`, and `data:`) so `ifDefined(...)` omits the
 * `href` attribute from the rendered anchor element.
 */
export function sanitizeHref(raw: string | undefined): string | undefined {
  if (typeof raw !== "string") return undefined;

  const cleaned = raw.replace(ASCII_CONTROL_CHARS, "").trim();
  if (cleaned.length === 0) return undefined;

  if (PROTOCOL_RELATIVE_PREFIX.test(cleaned)) return undefined;

  try {
    const parsed = new URL(cleaned, DUMMY_BASE_URL);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return undefined;
    return cleaned;
  } catch {
    return undefined;
  }
}

/**
 * Resolves the `rel` attribute for `<a target>` bindings.
 *
 * Preserves any explicit caller-supplied `rel` value. When `rel` is omitted and
 * `target` is an ASCII case-insensitive match for `"_blank"`, defaults to
 * `"noopener noreferrer"` to prevent reverse tabnabbing and `Referer` leakage.
 */
export function resolveLinkRel(target: string | undefined, rel: string | undefined): string | undefined {
  if (rel != null) return rel;
  return typeof target === "string" && target.toLowerCase() === "_blank" ? "noopener noreferrer" : undefined;
}
