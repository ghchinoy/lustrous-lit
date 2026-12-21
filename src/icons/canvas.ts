import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const canvas: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M8 15.5 14.5 9a1.41 1.41 0 0 1 2 2L10 17.5H8z" />`);
export default canvas;
