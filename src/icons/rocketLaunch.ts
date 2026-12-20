import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const rocketLaunch: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M14.5 9.5c3-3 5.5-5.5 5.5-5.5s-2.5 2.5-5.5 5.5" /><path d="M12 15 9 12c2.2-4.5 6-7.5 11-8-.5 5-3.5 8.8-8 11z" /><path d="M9 12 5.5 13 4 15.5l3.5.5M12 15l-1 3.5-2.5 1.5-.5-3.5" /><path d="M5.5 18.5c-1 1-1.5 2-1.5 2s1-.5 2-1.5" />`);
export default rocketLaunch;
