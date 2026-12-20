import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const doNotDisturbOn: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="12" cy="12" r="8.5" /><line x1="8" y1="12" x2="16" y2="12" />`);
export default doNotDisturbOn;
