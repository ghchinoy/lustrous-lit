import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const subdirectoryArrowRight: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M6 4v8.5a2.5 2.5 0 0 0 2.5 2.5H19" /><polyline points="15 11 19 15 15 19" />`,
  {
  directional: true,
  },
);
export default subdirectoryArrowRight;
