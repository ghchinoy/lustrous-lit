import { svg } from "lit";
import { defineLustrousIcon, type LustrousCustomIconDefinition } from "./runtime.js";

export const label: LustrousCustomIconDefinition = /* @__PURE__ */ defineLustrousIcon(
  () => svg`<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h10a1.5 1.5 0 0 1 1.2.6l4.3 5.9-4.3 5.9a1.5 1.5 0 0 1-1.2.6H5A1.5 1.5 0 0 1 3.5 17z" />`,
  {
  filledPaths: () => svg`<path d="M3.25 6.8A1.8 1.8 0 0 1 5.05 5h10.1a1.8 1.8 0 0 1 1.44.72L21 12l-4.41 6.28a1.8 1.8 0 0 1-1.44.72H5.05a1.8 1.8 0 0 1-1.8-1.8V6.8Z" fill="currentColor" stroke="none" />`,
  },
);
export default label;
