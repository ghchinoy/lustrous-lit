import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const visibility: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />`,
  {
  filledPaths: () => svg`<path fill-rule="evenodd" d="M2.2 12C3.9 7.8 7.5 5.2 12 5.2s8.1 2.6 9.8 6.8c-1.7 4.2-5.3 6.8-9.8 6.8S3.9 16.2 2.2 12ZM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Zm0 1.8a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z" fill="currentColor" stroke="none" />`,
  },
);
export default visibility;
