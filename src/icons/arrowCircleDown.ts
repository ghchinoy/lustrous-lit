import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowCircleDown: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="12" cy="12" r="9" /><line x1="12" y1="7.5" x2="12" y2="16" /><polyline points="8.5 12.5 12 16 15.5 12.5" />`);
export default arrowCircleDown;
