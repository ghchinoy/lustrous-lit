import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const terrain: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polygon points="14 6.5 7.5 18.5 20.5 18.5" /><polyline points="10.2 13.5 7.5 9.5 3.5 18.5 7.5 18.5" />`);
export default terrain;
