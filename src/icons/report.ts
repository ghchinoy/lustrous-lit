import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const report: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polygon points="8.5 3.5 15.5 3.5 20.5 8.5 20.5 15.5 15.5 20.5 8.5 20.5 3.5 15.5 3.5 8.5" /><line x1="12" y1="8" x2="12" y2="12.75" /><circle cx="12" cy="16" r="0.9" fill="currentColor" stroke="none" />`);
export default report;
