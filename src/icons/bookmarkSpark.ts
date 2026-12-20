import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const bookmarkSpark: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M13.5 4H7a2 2 0 0 0-2 2v14l6-3.5 6 3.5v-8.5" /><path d="M18.5 3c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8z" fill="currentColor" stroke="none" />`,
  {
  filledPaths: () => svg`<path d="M7 3.75h7.1A4.4 4.4 0 0 0 17.25 9.9v10.3a.6.6 0 0 1-.9.52L11 17.65l-5.35 3.07a.6.6 0 0 1-.9-.52V6A2.25 2.25 0 0 1 7 3.75Z" fill="currentColor" stroke="none" /><path d="M18.5 2.8c.32 1.75 1.15 2.58 2.9 2.9-1.75.32-2.58 1.15-2.9 2.9-.32-1.75-1.15-2.58-2.9-2.9 1.75-.32 2.58-1.15 2.9-2.9Z" fill="currentColor" stroke="none" />`,
  },
);
export default bookmarkSpark;
