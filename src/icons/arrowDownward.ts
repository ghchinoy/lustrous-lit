import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowDownward: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="12" y1="4.5" x2="12" y2="19" /><polyline points="6 13 12 19 18 13" />`);
export default arrowDownward;
