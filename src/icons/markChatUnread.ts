import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const markChatUnread: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M13.5 4H5a2 2 0 0 0-2 2v12l3.5-3H17a2 2 0 0 0 2-2v-2.5" /><circle cx="18" cy="6" r="2.5" />`);
export default markChatUnread;
