import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const formatUnderlined: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M7 4.5v6.5a5 5 0 0 0 10 0V4.5" /><line x1="5" y1="19.5" x2="19" y2="19.5" />`);
export default formatUnderlined;
