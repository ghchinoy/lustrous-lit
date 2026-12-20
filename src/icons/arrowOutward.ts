import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowOutward: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="6.5" y1="17.5" x2="17.5" y2="6.5" /><polyline points="8 6.5 17.5 6.5 17.5 16" />`);
export default arrowOutward;
