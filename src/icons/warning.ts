import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const warning: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><circle cx="12" cy="17" r="0.85" fill="currentColor" stroke="none" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M10.45 4.05 2.55 18.1a1.8 1.8 0 0 0 1.56 2.7h15.78a1.8 1.8 0 0 0 1.56-2.7l-7.9-14.05a1.78 1.78 0 0 0-3.1 0Zm.65 4.85h1.8v5.2h-1.8V8.9Zm.9 6.65a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z" fill="currentColor" stroke="none" />`,
  },
);
export default warning;
