import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const lock: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M12 2.75A4.75 4.75 0 0 0 7.25 7.5v2.75H6.5A2.25 2.25 0 0 0 4.25 12.5v6.25A2.25 2.25 0 0 0 6.5 21h11a2.25 2.25 0 0 0 2.25-2.25V12.5a2.25 2.25 0 0 0-2.25-2.25h-.75V7.5A4.75 4.75 0 0 0 12 2.75Zm-3 4.75a3 3 0 0 1 6 0v2.75H9V7.5Zm3 6.75a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z" fill="currentColor" stroke="none" />`,
  },
);
export default lock;
