import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const enterprise: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M7.5 20.5V4.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v16" /><path d="M3.5 20.5v-9a1 1 0 0 1 1-1h3" /><path d="M16.5 10.5h3a1 1 0 0 1 1 1v9" /><line x1="2.5" y1="20.5" x2="21.5" y2="20.5" /><path d="M10.75 7.5h2.5M10.75 11h2.5M10.75 14.25h2.5M10.5 20.5v-3h3v3" />`);
export default enterprise;
