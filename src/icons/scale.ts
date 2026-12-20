import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const scale: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="12" y1="3" x2="12" y2="21" /><path d="M5 7h14" /><path d="M5 7 2.5 13h5L5 7Z" /><path d="M19 7l-2.5 6h5L19 7Z" /><line x1="8" y1="21" x2="16" y2="21" />`);
export default scale;
