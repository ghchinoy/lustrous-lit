import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowBack: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<line x1="19.5" y1="12" x2="5" y2="12" /><polyline points="11 6 5 12 11 18" />`,
  {
  directional: true,
  },
);
export default arrowBack;
