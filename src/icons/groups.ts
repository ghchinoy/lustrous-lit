import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const groups: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="12" cy="7.5" r="2.75" /><path d="M7.5 19v-1.5a4.5 4.5 0 0 1 9 0V19" /><circle cx="5.5" cy="9.5" r="2" /><path d="M2.5 19v-1a3 3 0 0 1 3-3" /><circle cx="18.5" cy="9.5" r="2" /><path d="M21.5 19v-1a3 3 0 0 0-3-3" />`);
export default groups;
