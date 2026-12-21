import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const personAlert: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="9.5" cy="8" r="3.75" /><path d="M3 20v-1a4.75 4.75 0 0 1 4.75-4.75h3.5A4.75 4.75 0 0 1 16 19v1" /><line x1="19.5" y1="7.5" x2="19.5" y2="12.5" /><circle cx="19.5" cy="15.75" r="0.95" fill="currentColor" stroke="none" />`);
export default personAlert;
