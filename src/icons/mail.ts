import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const mail: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3" y="5" width="18" height="14" rx="2" /><polyline points="3.5 6 12 12.5 20.5 6" />`);
export default mail;
