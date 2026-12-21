import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const send: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M3.5 19.5 20.5 12 3.5 4.5 6.5 12z" /><line x1="6.5" y1="12" x2="13.5" y2="12" />`,
  {
  directional: true,
  },
);
export default send;
