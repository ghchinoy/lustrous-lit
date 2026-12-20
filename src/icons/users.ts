import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const users: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" /><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6" /><path d="M18.5 14.3a5 5 0 0 1 3 4.7v1" />`);
export default users;
