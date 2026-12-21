import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const star: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />`,
  {
  filledPaths: () => svg`<polygon points="12 3.2 14.41 9.08 20.75 9.56 15.9 13.67 17.41 19.84 12 16.5 6.59 19.84 8.1 13.67 3.25 9.56 9.59 9.08" fill="currentColor" stroke="none" />`,
  },
);
export default star;
