import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const creditCard: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3" y="5.5" width="18" height="13" rx="2" /><line x1="3" y1="10" x2="21" y2="10" /><line x1="6.5" y1="14.5" x2="10.5" y2="14.5" />`);
export default creditCard;
