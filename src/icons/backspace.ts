import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const backspace: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M20 6H9.2a1.8 1.8 0 0 0-1.4.7L3.5 12l4.3 5.3a1.8 1.8 0 0 0 1.4.7H20a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 20 6Zm-8 3.5 5 5m0-5-5 5" />`,
  {
  directional: true,
  },
);
export default backspace;
