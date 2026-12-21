import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const home: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M4 10.5 12 3.5l8 7V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />`,
  {
  filledPaths: () => svg`<path d="M12 3.1 3.4 10.6a.6.6 0 0 0 .4 1.05H4.5v8.1a1.25 1.25 0 0 0 1.25 1.25h4v-5.75h4.5V21h4a1.25 1.25 0 0 0 1.25-1.25v-8.1h.7a.6.6 0 0 0 .4-1.05L12 3.1Z" fill="currentColor" stroke="none" />`,
  },
);
export default home;
