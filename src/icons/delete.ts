import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

const deleteIcon: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polyline points="4.5 6.5 19.5 6.5" /><path d="M8.5 6.5V4.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v2" /><path d="M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13" /><line x1="10" y1="11" x2="10" y2="16.5" /><line x1="14" y1="11" x2="14" y2="16.5" />`);

export { deleteIcon as delete };
export default deleteIcon;
