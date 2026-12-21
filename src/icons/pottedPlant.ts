import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const pottedPlant: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M7 14.5h10l-1.4 5.3a1 1 0 0 1-1 .7H9.4a1 1 0 0 1-1-.7z" /><path d="M12 14.5V9" /><path d="M12 10c0-3 2-5.5 5.5-5.5 0 3.5-2.5 5.5-5.5 5.5z" /><path d="M12 11.5C12 9 10.3 7 7 7c0 3 1.8 4.5 5 4.5z" />`);
export default pottedPlant;
