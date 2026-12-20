import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const arrowForwardIos: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polyline points="8 3.5 16.5 12 8 20.5" />`,
  {
  directional: true,
  },
);
export default arrowForwardIos;
