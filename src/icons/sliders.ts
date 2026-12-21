import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const sliders: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="9" cy="6" r="2" fill="var(--lustrous-color-surface-bright)" /><circle cx="15" cy="12" r="2" fill="var(--lustrous-color-surface-bright)" /><circle cx="10" cy="18" r="2" fill="var(--lustrous-color-surface-bright)" />`);
export default sliders;
