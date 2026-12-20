import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const checkBox: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<rect x="4" y="4" width="16" height="16" rx="2.5" /><polyline points="8 12 11 15 16.5 9.5" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M6.25 3.5h11.5A2.75 2.75 0 0 1 20.5 6.25v11.5a2.75 2.75 0 0 1-2.75 2.75H6.25A2.75 2.75 0 0 1 3.5 17.75V6.25A2.75 2.75 0 0 1 6.25 3.5Zm10.85 5.9-6.3 6.3-3.5-3.5 1.3-1.3 2.2 2.2 5-5 1.3 1.3Z" fill="currentColor" stroke="none" />`,
  },
);
export default checkBox;
