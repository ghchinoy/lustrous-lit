import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const shuffle: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polyline points="16 4 20 4 20 8" /><line x1="4" y1="20" x2="20" y2="4" /><polyline points="20 16 20 20 16 20" /><line x1="14.5" y1="14.5" x2="20" y2="20" /><line x1="4" y1="4" x2="9.5" y2="9.5" />`);
export default shuffle;
