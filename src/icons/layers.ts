import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const layers: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 12 12 17 22 12" /><polyline points="2 17 12 22 22 17" />`);
export default layers;
