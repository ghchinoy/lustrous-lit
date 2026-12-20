import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const clock: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" />`);
export default clock;
