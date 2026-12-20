import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const trophy: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M7.5 4.5h9v5.25a4.5 4.5 0 0 1-9 0V4.5Z" /><path d="M7.5 6.25H4.5v1.5a3 3 0 0 0 3 3" /><path d="M16.5 6.25h3v1.5a3 3 0 0 1-3 3" /><line x1="12" y1="14.25" x2="12" y2="19.5" /><line x1="8" y1="19.5" x2="16" y2="19.5" />`);
export default trophy;
