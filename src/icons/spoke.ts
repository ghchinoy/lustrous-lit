import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const spoke: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="12" cy="12.25" r="2.25" /><circle cx="12" cy="5" r="2" /><circle cx="5.7" cy="17" r="2" /><circle cx="18.3" cy="17" r="2" /><line x1="12" y1="7" x2="12" y2="10" /><line x1="10.2" y1="13.6" x2="7.3" y2="15.8" /><line x1="13.8" y1="13.6" x2="16.7" y2="15.8" />`);
export default spoke;
