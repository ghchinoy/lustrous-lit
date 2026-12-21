import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const stopCircle: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="8.5" /><rect x="9.25" y="9.25" width="5.5" height="5.5" rx="0.8" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM9.1 8.5h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6H9.1a.6.6 0 0 1-.6-.6V9.1a.6.6 0 0 1 .6-.6Z" fill="currentColor" stroke="none" />`,
  },
);
export default stopCircle;
