import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const mobileChat: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M10.5 3.5H7.5a2 2 0 0 0-2 2v13.5a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V14" /><line x1="9.5" y1="18" x2="12.5" y2="18" /><path d="M12.5 5.5a1.5 1.5 0 0 1 1.5-1.5h5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4l-2.5 2V5.5Z" />`);
export default mobileChat;
