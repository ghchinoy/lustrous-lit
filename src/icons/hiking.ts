import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const hiking: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="13.5" cy="4.5" r="1.75" /><path d="M10.5 8.5 9 21M10.5 8.5l3 2.5 3.5 1M11.5 14.5 15 21" /><path d="M17.5 8.5v12.5" /><rect x="6" y="8.5" width="2.8" height="5" rx="1" />`);
export default hiking;
