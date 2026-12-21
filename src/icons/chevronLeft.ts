import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const chevronLeft: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polyline points="15 6 9 12 15 18" />`,
  {
  directional: true,
  },
);
export default chevronLeft;
