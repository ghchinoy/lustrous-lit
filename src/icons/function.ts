import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

const functionIcon: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M16.8 5.2a2.4 2.4 0 0 0-4.2 1.2l-1.2 11.2a2.4 2.4 0 0 1-4.2 1.2" /><line x1="8.2" y1="12" x2="15.4" y2="12" />`);

export { functionIcon as function };
export default functionIcon;
