import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const flag: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M5.5 21V4" /><path d="M5.5 4.5h11l-2 4 2 4h-11" />`,
  {
  filledPaths: () => svg`<path d="M5.5 3.25a.9.9 0 0 1 .9.9v.35h10.4a.75.75 0 0 1 .67 1.09L15.7 9l1.77 3.41a.75.75 0 0 1-.67 1.09H6.4v6.75a.9.9 0 0 1-1.8 0V4.15a.9.9 0 0 1 .9-.9Z" fill="currentColor" stroke="none" />`,
  },
);
export default flag;
