import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const checkCircle: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="9" /><polyline points="16 9.5 10.5 15 8 12.5" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm4.7 6.7-6.1 6.1-3.3-3.3 1.3-1.3 2 2 4.8-4.8 1.3 1.3Z" fill="currentColor" stroke="none" />`,
  },
);
export default checkCircle;
