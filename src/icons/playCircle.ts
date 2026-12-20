import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const playCircle: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l5.5-3.5z" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM9.75 8.15v7.7L16.1 12l-6.35-3.85Z" fill="currentColor" stroke="none" />`,
  },
);
export default playCircle;
