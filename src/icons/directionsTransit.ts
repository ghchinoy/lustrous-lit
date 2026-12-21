import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const directionsTransit: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="5" y="3.5" width="14" height="14" rx="3" /><line x1="5" y1="11.5" x2="19" y2="11.5" /><line x1="12" y1="3.5" x2="12" y2="11.5" /><circle cx="8.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" /><circle cx="15.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" /><line x1="8" y1="17.5" x2="6" y2="20.5" /><line x1="16" y1="17.5" x2="18" y2="20.5" />`);
export default directionsTransit;
