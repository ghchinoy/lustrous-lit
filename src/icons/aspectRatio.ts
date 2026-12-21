import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const aspectRatio: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3" y="5" width="18" height="14" rx="2" /><polyline points="6.5 11.5 6.5 8.5 9.5 8.5" /><polyline points="17.5 12.5 17.5 15.5 14.5 15.5" />`);
export default aspectRatio;
