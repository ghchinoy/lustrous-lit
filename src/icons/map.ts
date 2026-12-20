import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const map: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<polygon points="3.5 6 9 3.75 15 6 20.5 3.75 20.5 18 15 20.25 9 18 3.5 20.25" /><line x1="9" y1="3.75" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="20.25" />`);
export default map;
