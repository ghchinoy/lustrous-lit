import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const webTraffic: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="m10.5 10.5 3.2 9.5 1.9-3.9 3.9-1.9-9-3.7Z" /><line x1="10.5" y1="4" x2="10.5" y2="6.8" /><line x1="4" y1="10.5" x2="6.8" y2="10.5" /><line x1="5.9" y1="5.9" x2="7.9" y2="7.9" /><line x1="15.1" y1="5.9" x2="13.1" y2="7.9" /><line x1="5.9" y1="15.1" x2="7.9" y2="13.1" />`);
export default webTraffic;
