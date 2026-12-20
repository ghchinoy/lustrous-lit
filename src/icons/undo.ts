import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const undo: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polyline points="8 5 4 9 8 13" /><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9" />`,
  {
  directional: true,
  },
);
export default undo;
