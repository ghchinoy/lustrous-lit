import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const error: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="9" /><line x1="12" y1="7.5" x2="12" y2="12.75" /><circle cx="12" cy="16.25" r="0.85" fill="currentColor" stroke="none" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm-.95 4.7h1.9v6.1h-1.9V7.2Zm.95 7.45a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z" fill="currentColor" stroke="none" />`,
  },
);
export default error;
