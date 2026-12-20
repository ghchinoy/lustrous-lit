import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const addImage: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M19 11V5.5A2 2 0 0 0 17 3.5H5.5a2 2 0 0 0-2 2V17a2 2 0 0 0 2 2H11" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m3.5 15.5 4.5-4.5 3.5 3.5" /><path d="M17.5 14v6M14.5 17h6" />`);
export default addImage;
