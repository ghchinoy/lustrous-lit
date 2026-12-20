import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const restaurant: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M7 3.5v6a2.5 2.5 0 0 0 5 0v-6M9.5 3.5v17" /><path d="M17 3.5v17M17 13.5h-2.5V6.5A3 3 0 0 1 17 3.5" />`);
export default restaurant;
