import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const formatListBulleted: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="5" cy="6.5" r="1.2" fill="currentColor" stroke="none" /><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="5" cy="17.5" r="1.2" fill="currentColor" stroke="none" /><line x1="9.5" y1="6.5" x2="20" y2="6.5" /><line x1="9.5" y1="12" x2="20" y2="12" /><line x1="9.5" y1="17.5" x2="20" y2="17.5" />`,
  {
  directional: true,
  },
);
export default formatListBulleted;
