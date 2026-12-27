import "@ghchinoy/lustrous-lit/theme.css";
import "@ghchinoy/lustrous-lit/fonts.css";
import { svg } from "lit";
import {
  activity,
  bolt,
  check,
  checkCircle,
  chevronUp,
  close,
  darkMode,
  database,
  domain,
  encrypted,
  error,
  formatListBulleted,
  globe,
  grid,
  hourglassEmpty,
  info,
  keyboard,
  layers,
  lightMode,
  link,
  mail,
  menu,
  modeAuto,
  moreVert,
  package as packageIcon,
  palette,
  refresh,
  registerLustrousIcons,
  replay,
  rocketLaunch,
  scale,
  settings,
  share2,
  shield,
  sliders,
  sync,
  terminal,
  trendingDown,
  trendingFlat,
  trendingUp,
  verifiedUser,
  visibility,
  warning,
} from "@ghchinoy/lustrous-lit/icons";
import {
  installLustrousTheme,
  readLustrousThemePreference,
  setLustrousTheme,
} from "@ghchinoy/lustrous-lit/theme";
import "./app-shell.js";

declare module "@ghchinoy/lustrous-lit/components/lustrous-icon" {
  interface LustrousCustomIconMap {
    meridianLogo: true;
  }
}

installLustrousTheme();
setLustrousTheme(readLustrousThemePreference("meridian.theme"));

registerLustrousIcons({
  activity,
  bolt,
  check,
  checkCircle,
  chevronUp,
  close,
  darkMode,
  database,
  domain,
  encrypted,
  error,
  formatListBulleted,
  globe,
  grid,
  hourglassEmpty,
  info,
  keyboard,
  layers,
  lightMode,
  link,
  mail,
  menu,
  modeAuto,
  moreVert,
  package: packageIcon,
  palette,
  refresh,
  replay,
  rocketLaunch,
  scale,
  settings,
  share2,
  shield,
  sliders,
  sync,
  terminal,
  trendingDown,
  trendingFlat,
  trendingUp,
  verifiedUser,
  visibility,
  warning,
  meridianLogo: {
    paths: svg`
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    `,
    directional: false,
  },
});

const mount = document.getElementById("app") ?? document.body;
if (!mount.querySelector("meridian-app-shell")) {
  mount.append(document.createElement("meridian-app-shell"));
}
