import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowForward: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<line x1="4.5" y1="12" x2="19" y2="12" /><polyline points="13 6 19 12 13 18" />`,
  {
  directional: true,
  },
);
export default arrowForward;
