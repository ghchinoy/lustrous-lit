import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const palette: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(() => svg`<path d="M12 3a9 9 0 0 0 0 18 1.8 1.8 0 0 0 1.8-1.8c0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1a1.8 1.8 0 0 1 1.8-1.8H16a5 5 0 0 0 5-5c0-4-4-7.1-9-7.1z" /><circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="10" cy="7.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="14.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="16.8" cy="11" r="1.1" fill="currentColor" stroke="none" />`);
export default palette;
