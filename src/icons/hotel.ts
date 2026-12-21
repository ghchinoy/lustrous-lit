import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const hotel: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="3" y1="6.5" x2="3" y2="18" /><line x1="3" y1="15" x2="21" y2="15" /><path d="M10.5 15v-4.5a2 2 0 0 1 2-2h5.5a3 3 0 0 1 3 3V18" /><circle cx="6.75" cy="11.25" r="1.75" />`);
export default hotel;
