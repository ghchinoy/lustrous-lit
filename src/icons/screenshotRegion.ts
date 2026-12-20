import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const screenshotRegion: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8" /><path d="M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8" /><path d="M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16" /><path d="M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" /><line x1="10.75" y1="4" x2="13.25" y2="4" /><line x1="10.75" y1="20" x2="13.25" y2="20" /><line x1="4" y1="10.75" x2="4" y2="13.25" /><line x1="20" y1="10.75" x2="20" y2="13.25" /><path d="M12 9.5v5M9.5 12h5" />`);
export default screenshotRegion;
