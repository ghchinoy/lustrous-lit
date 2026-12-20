import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const redo: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polyline points="16 5 20 9 16 13" /><path d="M20 9H10a5.5 5.5 0 0 0 0 11h5" />`,
  {
  directional: true,
  },
);
export default redo;
