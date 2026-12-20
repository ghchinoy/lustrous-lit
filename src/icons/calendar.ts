import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const calendar: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9.5h16M8.5 3v4M15.5 3v4" /><rect x="13" y="13" width="3.5" height="3.5" rx="0.5" />`);
export default calendar;
