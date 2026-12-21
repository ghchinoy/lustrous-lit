import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const widgets: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3.5" y="4.5" width="6.5" height="6.5" rx="1.2" /><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" /><rect x="13" y="14" width="6.5" height="6.5" rx="1.2" /><polygon points="16.25 3.55 20.45 7.75 16.25 11.95 12.05 7.75" />`);
export default widgets;
