import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const park: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polygon points="12 3.5 6 11.5 9.5 11.5 5 17.5 19 17.5 14.5 11.5 18 11.5" /><line x1="12" y1="17.5" x2="12" y2="21" />`);
export default park;
