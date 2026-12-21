import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const calendarMonth: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3.5" y="5" width="17" height="15.5" rx="2" /><line x1="8" y1="3" x2="8" y2="6.5" /><line x1="16" y1="3" x2="16" y2="6.5" /><line x1="3.5" y1="9.5" x2="20.5" y2="9.5" /><circle cx="8" cy="13.25" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="13.25" r="1" fill="currentColor" stroke="none" /><circle cx="16" cy="13.25" r="1" fill="currentColor" stroke="none" /><circle cx="8" cy="16.75" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="16.75" r="1" fill="currentColor" stroke="none" /><circle cx="16" cy="16.75" r="1" fill="currentColor" stroke="none" />`);
export default calendarMonth;
