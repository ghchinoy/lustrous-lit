import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const pauseCircle: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="9" /><line x1="10" y1="9" x2="10" y2="15" /><line x1="14" y1="9" x2="14" y2="15" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM8.9 8.5h2.15v7H8.9v-7Zm4.05 0h2.15v7h-2.15v-7Z" fill="currentColor" stroke="none" />`,
  },
);
export default pauseCircle;
