/**
 * Lightweight persisted brand customization state helpers for Meridian Studio.
 *
 * Kept separate from `theme-presets.ts` so the app shell entry chunk does not bundle
 * full palette definitions when the visitor uses the default Lustrous Sapphire theme.
 */

export type BrandPresetId = "default" | "emerald" | "copper" | "amethyst" | "oceanic";
export type RadiusProfileId = "preset" | "sharp" | "architectural" | "soft";

export interface BrandCustomizationState {
  readonly preset: BrandPresetId;
  readonly radius: RadiusProfileId;
  readonly monoDisplay: boolean;
}

export const DEFAULT_BRAND_STATE: BrandCustomizationState = {
  preset: "default",
  radius: "preset",
  monoDisplay: false,
};

export const BRAND_STORAGE_KEY = "meridian.brand";

export const BRAND_PRESET_SHORT_NAMES: Readonly<Record<BrandPresetId, string>> = {
  default: "Lustrous",
  emerald: "Emerald",
  copper: "Copper",
  amethyst: "Amethyst",
  oceanic: "Oceanic",
};

const VALID_PRESET_IDS: ReadonlySet<string> = new Set<BrandPresetId>([
  "default",
  "emerald",
  "copper",
  "amethyst",
  "oceanic",
]);

export function isDefaultBrandState(state: BrandCustomizationState): boolean {
  return state.preset === "default" && state.radius === "preset" && !state.monoDisplay;
}

export function readStoredBrandCustomization(): BrandCustomizationState {
  try {
    const raw = globalThis.localStorage?.getItem(BRAND_STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_STATE;
    const parsed = JSON.parse(raw) as Partial<BrandCustomizationState>;
    const validPreset: BrandPresetId =
      typeof parsed.preset === "string" && VALID_PRESET_IDS.has(parsed.preset)
        ? (parsed.preset as BrandPresetId)
        : "default";
    const validRadius: RadiusProfileId =
      parsed.radius === "sharp" || parsed.radius === "architectural" || parsed.radius === "soft"
        ? parsed.radius
        : "preset";
    return {
      preset: validPreset,
      radius: validRadius,
      monoDisplay: Boolean(parsed.monoDisplay),
    };
  } catch {
    return DEFAULT_BRAND_STATE;
  }
}
