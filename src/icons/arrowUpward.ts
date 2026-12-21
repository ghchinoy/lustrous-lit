import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowUpward: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="12" y1="19.5" x2="12" y2="5" /><polyline points="6 11 12 5 18 11" />`);
export default arrowUpward;
