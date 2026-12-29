/**
 * Shared HTML text-editing attribute normalizers (`spellcheck`, `autocorrect`, `autocapitalize`)
 * for shadow-DOM text controls (`<lustrous-text-input>`, `<lustrous-text-area>`, `<lustrous-search-bar>`).
 *
 * Preserves native browser/platform defaults by returning `undefined` when omitted or removed.
 */

export const TEXT_EDITING_OBSERVED_ATTRIBUTES = ["spellcheck", "autocorrect", "autocapitalize"] as const;

export type LustrousSpellcheckAttr = "true" | "false";
export type LustrousAutocorrectAttr = "on" | "off";

/** Normalizes `spellcheck` attribute or IDL property input into `"true" | "false" | undefined`. */
export function normalizeSpellcheckAttr(raw: unknown): LustrousSpellcheckAttr | undefined {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === "boolean") return raw ? "true" : "false";
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === "false") return "false";
  if (normalized === "" || normalized === "true") return "true";
  return undefined;
}

/** Normalizes `autocorrect` attribute or IDL property input into `"on" | "off" | undefined`. */
export function normalizeAutocorrectAttr(raw: unknown): LustrousAutocorrectAttr | undefined {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === "boolean") return raw ? "on" : "off";
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === "off" || normalized === "false") return "off";
  if (normalized === "" || normalized === "on" || normalized === "true") return "on";
  return undefined;
}

/** Normalizes `autocapitalize` attribute or IDL property input, omitting empty strings. */
export function normalizeAutocapitalizeAttr(raw: unknown): string | undefined {
  if (raw === null || raw === undefined) return undefined;
  const normalized = String(raw).trim();
  return normalized.length > 0 ? normalized : undefined;
}
