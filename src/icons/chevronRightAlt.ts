import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const chevronRightAlt: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polyline points="10 7 15 12 10 17" />`,
  {
  directional: true,
  },
);
export default chevronRightAlt;
