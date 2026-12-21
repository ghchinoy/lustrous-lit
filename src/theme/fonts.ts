const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

const LATIN_UNICODE_RANGE =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

const CODE_LATIN_UNICODE_RANGE =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2190-2193, U+21D2, U+2212, U+2215, U+FEFF, U+FFFD";

const LATIN_EXT_UNICODE_RANGE =
  "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1EFF, U+2020, U+20A0-20AB, U+20AD-20C1, U+2113, U+2C60-2C7F, U+A720-A7FF";

function resolveBaseOrigin(doc: Document): string {
  const docBase = doc.baseURI;
  if (docBase) {
    try {
      const parsed = new URL(docBase);
      if (ALLOWED_PROTOCOLS.has(parsed.protocol)) {
        return parsed.href;
      }
    } catch {
      // Fall through to import.meta.url when doc.baseURI is invalid or opaque.
    }
  }
  return import.meta.url;
}

function normalizeFontBaseUrl(baseUrl: string | URL | undefined, doc: Document): URL {
  if (baseUrl === undefined) {
    // Default module-relative bundled fonts stay trusted even on non-HTTP origins
    // (e.g. file:, chrome-extension:, Electron/Tauri, or JSDOM).
    return new URL(/* @vite-ignore */ "../../fonts/", import.meta.url);
  }

  const raw = baseUrl instanceof URL ? baseUrl.href : String(baseUrl);
  if (CONTROL_CHAR_RE.test(raw)) {
    throw new TypeError("installLustrousFonts: baseUrl must not contain control characters.");
  }
  const resolved = baseUrl instanceof URL ? new URL(raw) : new URL(raw, resolveBaseOrigin(doc));

  if (!ALLOWED_PROTOCOLS.has(resolved.protocol)) {
    throw new TypeError(
      `installLustrousFonts: unsupported URL protocol "${resolved.protocol}". Only http: and https: URLs are allowed.`,
    );
  }

  return resolved;
}

function buildFontUrl(base: URL, file: string): string {
  const url = new URL(base.href);
  const pathname = url.pathname.endsWith("/") ? url.pathname : `${url.pathname}/`;
  url.pathname = `${pathname}${file}`;
  url.hash = "";
  return url.href;
}

function escapeCssString(value: string): string {
  return value.replace(/[\\"\u0000-\u001f\u007f]/g, (ch) => {
    if (ch === "\\" || ch === '"') return `\\${ch}`;
    if (ch === "\u0000") return "\ufffd";
    return `\\${ch.codePointAt(0)!.toString(16)} `;
  });
}

/**
 * Programmatic alternative to linking `fonts/lustrous-fonts.css`.
 *
 * `@font-face` must be declared at document level, so this injects a stylesheet
 * into `document.head`. `baseUrl` defaults to this package's `fonts/` directory
 * relative to the module URL; pass a custom `http:`, `https:`, or relative URL
 * when hosting fonts elsewhere.
 */
export function installLustrousFonts(baseUrl?: string | URL, doc: Document | undefined = globalThis.document): void {
  if (!doc || !doc.head || doc.querySelector("style[data-lustrous-fonts]")) return;
  const base = normalizeFontBaseUrl(baseUrl, doc);
  const face = (
    family: string,
    file: string,
    weight: string,
    unicodeRange: string,
    style = "normal",
    extra = "",
  ) => {
    const url = escapeCssString(buildFontUrl(base, file));
    return `@font-face { font-family: "${family}"; src: url("${url}") format("woff2-variations"), url("${url}") format("woff2"); font-weight: ${weight}; ${extra ? `${extra} ` : ""}font-style: ${style}; font-display: swap; unicode-range: ${unicodeRange}; }`;
  };
  const style = doc.createElement("style");
  style.dataset.lustrousFonts = "";
  style.textContent = [
    face("Google Sans Flex", "GoogleSansFlex-latin-ext.woff2", "400 700", LATIN_EXT_UNICODE_RANGE, "normal", "font-stretch: 98% 100%;"),
    face("Google Sans Flex", "GoogleSansFlex-latin.woff2", "400 700", LATIN_UNICODE_RANGE, "normal", "font-stretch: 98% 100%;"),
    face("Google Sans Code", "GoogleSansCode-latin-ext.woff2", "300 800", LATIN_EXT_UNICODE_RANGE),
    face("Google Sans Code", "GoogleSansCode-latin.woff2", "300 800", CODE_LATIN_UNICODE_RANGE),
    face("Google Sans Code", "GoogleSansCode-Italic-latin-ext.woff2", "300 800", LATIN_EXT_UNICODE_RANGE, "italic"),
    face("Google Sans Code", "GoogleSansCode-Italic-latin.woff2", "300 800", CODE_LATIN_UNICODE_RANGE, "italic"),
  ].join("\n");
  doc.head.append(style);
}
