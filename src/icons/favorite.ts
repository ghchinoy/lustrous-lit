import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const favorite: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M12 20.2 4.9 13.4a4.8 4.8 0 0 1 6.8-6.8L12 6.9l.3-.3a4.8 4.8 0 0 1 6.8 6.8z" />`,
  {
  filledPaths: () => svg`<path d="M12 20.5 4.7 13.5a5 5 0 0 1 7.05-7.08l.25.26.25-.26a5 5 0 0 1 7.05 7.08Z" fill="currentColor" stroke="none" />`,
  },
);
export default favorite;
