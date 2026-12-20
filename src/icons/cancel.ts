import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const cancel: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<circle cx="12" cy="12" r="9" /><line x1="9" y1="9" x2="15" y2="15" /><line x1="15" y1="9" x2="9" y2="15" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM12 10.7 9.4 8.1 8.1 9.4 10.7 12l-2.6 2.6 1.3 1.3 2.6-2.6 2.6 2.6 1.3-1.3L13.3 12l2.6-2.6-1.3-1.3L12 10.7Z" fill="currentColor" stroke="none" />`,
  },
);
export default cancel;
