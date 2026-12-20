import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const folder: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />`,
  {
  filledPaths: () => svg`<path d="M4.25 3.75h5.1l2.1 2.75h8.3A2 2 0 0 1 21.75 8.5v9.75a2 2 0 0 1-2 2h-15.5a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2Z" fill="currentColor" stroke="none" />`,
  },
);
export default folder;
