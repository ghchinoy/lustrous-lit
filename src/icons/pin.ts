import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const pin: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M9 3.5h6l-1 5.5 3.5 3.5v1.5h-11V12.5L10 9z" /><line x1="12" y1="14" x2="12" y2="20.5" />`,
  {
  filledPaths: () => svg`<path d="M8.5 3.25h7a.75.75 0 0 1 .74.88L15.1 9l3.15 3.15a.75.75 0 0 1 .22.53v1.32a.75.75 0 0 1-.75.75h-4.87v5.25a.85.85 0 0 1-1.7 0v-5.25H6.28a.75.75 0 0 1-.75-.75v-1.32c0-.2.08-.39.22-.53L8.9 9 7.76 4.13a.75.75 0 0 1 .74-.88Z" fill="currentColor" stroke="none" />`,
  },
);
export default pin;
