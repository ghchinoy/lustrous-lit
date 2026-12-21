import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const chevronRight: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polyline points="9 6 15 12 9 18" />`,
  {
  directional: true,
  },
);
export default chevronRight;
