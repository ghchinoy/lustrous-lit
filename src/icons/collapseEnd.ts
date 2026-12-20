import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const collapseEnd: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><line x1="9.5" y1="4.5" x2="9.5" y2="19.5" />`,
  {
  inlineEnd: true,
  },
);
export default collapseEnd;
