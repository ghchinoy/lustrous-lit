import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const checklist: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polyline points="3.5 8 5.5 10 9.25 6" /><line x1="12" y1="8.25" x2="20.5" y2="8.25" /><polyline points="3.5 16 5.5 18 9.25 14" /><line x1="12" y1="16.25" x2="20.5" y2="16.25" />`);
export default checklist;
