import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const modeAuto: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="12" cy="12" r="8.5" /><path d="M9 16l3-8 3 8" /><line x1="10" y1="13.5" x2="14" y2="13.5" />`);
export default modeAuto;
