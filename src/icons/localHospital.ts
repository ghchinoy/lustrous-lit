import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const localHospital: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="M12 8v8M8 12h8" />`);
export default localHospital;
