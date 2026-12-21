import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const extension: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M5 8.5a1.5 1.5 0 0 1 1.5-1.5H10V6a2 2 0 1 1 4 0v1h3.5A1.5 1.5 0 0 1 19 8.5V12h-1a2 2 0 1 0 0 4h1v3.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-3.5h1a2 2 0 1 0 0-4H5z" />`);
export default extension;
