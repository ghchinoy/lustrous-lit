import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const networkNode: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="18" cy="5" r="2.75" /><circle cx="6" cy="12" r="2.75" /><circle cx="18" cy="19" r="2.75" /><line x1="8.5" y1="13.4" x2="15.5" y2="17.6" /><line x1="15.5" y1="6.4" x2="8.5" y2="10.6" />`);
export default networkNode;
