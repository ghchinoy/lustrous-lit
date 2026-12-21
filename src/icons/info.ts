import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const info: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="9" /><line x1="12" y1="16" x2="12" y2="11.5" /><circle cx="12" cy="8.25" r="0.85" fill="currentColor" stroke="none" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.65a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm-.95 3.75h1.9v5.9h-1.9v-5.9Z" fill="currentColor" stroke="none" />`,
  },
);
export default info;
