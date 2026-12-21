import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const lightbulb: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5V16c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />`,
  {
  filledPaths: () => svg`<path d="M12 2.75a6.5 6.5 0 0 0-3.9 11.7c.68.52 1.15 1.28 1.15 2.1v.2a.75.75 0 0 0 .75.75h4a.75.75 0 0 0 .75-.75v-.2c0-.82.47-1.58 1.15-2.1A6.5 6.5 0 0 0 12 2.75Z" fill="currentColor" stroke="none" /><rect x="9.25" y="18.25" width="5.5" height="1.35" rx="0.675" fill="currentColor" stroke="none" /><rect x="10.25" y="20.25" width="3.5" height="1.3" rx="0.65" fill="currentColor" stroke="none" />`,
  },
);
export default lightbulb;
