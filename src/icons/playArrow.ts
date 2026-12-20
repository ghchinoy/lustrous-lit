import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const playArrow: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10-6.5a1 1 0 0 0 0-1.72l-10-6.5A1 1 0 0 0 8 5.5z" />`,
  {
  filledPaths: () => svg`<path d="M7.5 5.3v13.4a1.1 1.1 0 0 0 1.68.93l10.6-6.7a1.1 1.1 0 0 0 0-1.86l-10.6-6.7A1.1 1.1 0 0 0 7.5 5.3Z" fill="currentColor" stroke="none" />`,
  },
);
export default playArrow;
