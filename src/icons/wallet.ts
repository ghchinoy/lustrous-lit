import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const wallet: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3.5" y="5.5" width="17" height="13.5" rx="2" /><path d="M16 10h4.5v4.5H16a2.25 2.25 0 0 1 0-4.5Z" /><circle cx="16.5" cy="12.25" r="0.8" fill="currentColor" stroke="none" />`);
export default wallet;
