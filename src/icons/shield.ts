import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const shield: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />`,
  {
  filledPaths: () => svg`<path d="M12 2.5 4 5.4v6.4c0 5.5 7.1 9.1 7.72 9.4a.65.65 0 0 0 .56 0C12.9 20.9 20 17.3 20 11.8V5.4L12 2.5Z" fill="currentColor" stroke="none" />`,
  },
);
export default shield;
