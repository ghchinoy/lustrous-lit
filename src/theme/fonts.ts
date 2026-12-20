const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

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
  let resolved: URL;
  if (baseUrl === undefined) {
    resolved = new URL(/* @vite-ignore */ "../../fonts/", import.meta.url);
  } else {
    const raw = baseUrl instanceof URL ? baseUrl.href : String(baseUrl);
    if (CONTROL_CHAR_RE.test(raw)) {
      throw new TypeError("installLustrousFonts: baseUrl must not contain control characters.");
    }
    resolved = baseUrl instanceof URL ? new URL(raw) : new URL(raw, resolveBaseOrigin(doc));
  }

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
  const face = (family: string, file: string, weight: string, style = "normal", extra = "") => {
    const url = escapeCssString(buildFontUrl(base, file));
    return `@font-face { font-family: "${family}"; src: url("${url}") format("woff2"); font-weight: ${weight}; font-style: ${style}; font-display: swap; ${extra} }`;
  };
  const style = doc.createElement("style");
  style.dataset.lustrousFonts = "";
  style.textContent = [
    face("Google Sans Flex", "GoogleSansFlex-latin.woff2", "1 1000", "normal", "font-stretch: 75% 100%;"),
    face("Google Sans Code", "GoogleSansCode-latin.woff2", "300 800"),
    face("Google Sans Code", "GoogleSansCode-Italic-latin.woff2", "300 800", "italic"),
  ].join("\n");
  doc.head.append(style);
}
