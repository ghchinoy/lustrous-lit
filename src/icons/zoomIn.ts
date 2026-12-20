import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const zoomIn: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16" y2="16" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />`);
export default zoomIn;
