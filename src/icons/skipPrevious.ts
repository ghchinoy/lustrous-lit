import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const skipPrevious: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="6" y1="6" x2="6" y2="18" /><polygon points="18.5 6 9.5 12 18.5 18" />`);
export default skipPrevious;
