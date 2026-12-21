import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const bolt: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polygon points="13 3 5.5 13.5 11.5 13.5 10.5 21 18.5 10.5 12.5 10.5" />`,
  {
  filledPaths: () => svg`<path d="M13.35 2.8 5.2 13.7h5.9l-1.1 7.5 8.8-10.9h-5.9l.45-7.5Z" fill="currentColor" stroke="none" />`,
  },
);
export default bolt;
