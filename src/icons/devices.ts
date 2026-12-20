import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const devices: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M4 16V6.5A1.5 1.5 0 0 1 5.5 5h12A1.5 1.5 0 0 1 19 6.5V8" /><path d="M2.5 19h11" /><rect x="16" y="10" width="5.5" height="9" rx="1.25" />`);
export default devices;
