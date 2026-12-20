import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const stop: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<rect x="6" y="6" width="12" height="12" rx="2" />`,
  {
  filledPaths: () => svg`<rect x="5.5" y="5.5" width="13" height="13" rx="2.25" fill="currentColor" stroke="none" />`,
  },
);
export default stop;
