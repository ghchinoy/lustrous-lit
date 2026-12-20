import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const openInBrowser: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M8.5 19H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-3.5" /><line x1="3" y1="8.75" x2="21" y2="8.75" /><line x1="12" y1="20.5" x2="12" y2="12.25" /><polyline points="9 15.25 12 12.25 15 15.25" />`);
export default openInBrowser;
