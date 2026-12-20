import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const formatListNumbered: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<line x1="10" y1="6.5" x2="20" y2="6.5" /><line x1="10" y1="12" x2="20" y2="12" /><line x1="10" y1="17.5" x2="20" y2="17.5" /><path d="M4.5 5.2h1.3v3.6M4.3 8.8h2" /><path d="M4.2 10.8h2a1 1 0 0 1 0 1.6l-2 1.6h2.3" /><path d="M4.2 16h2a.9.9 0 0 1 0 1.5.9.9 0 0 1 0 1.5h-2" />`);
export default formatListNumbered;
