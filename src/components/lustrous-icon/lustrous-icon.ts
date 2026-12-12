import { css, html, nothing, svg, type SVGTemplateResult } from "lit";
import { customElement, property } from "lit/decorators.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousIconStyles } from "../../theme/theme.js";
import { iconSizes, iconStrokes, type LustrousIconSize } from "../../theme/tokens.js";

export { lustrousIconStyles } from "../../theme/theme.js";
export type { LustrousIconSize } from "../../theme/tokens.js";

function nearestSize(px: number): LustrousIconSize {
  let best: LustrousIconSize = "s";
  for (const k of Object.keys(iconSizes) as LustrousIconSize[]) {
    if (Math.abs(iconSizes[k] - px) < Math.abs(iconSizes[best] - px)) best = k;
  }
  return best;
}

/** Core built-in Lustrous icon names (24×24 stroke grid, hermetic inline SVGs). */
export type LustrousCoreIconName =
  | "accountBalance"
  | "activity"
  | "add"
  | "addImage"
  | "addPhotoAlternate"
  | "album"
  | "altRoute"
  | "alternateEmail"
  | "apps"
  | "archive"
  | "arrowBack"
  | "arrowCircleDown"
  | "arrowDownward"
  | "arrowDropDown"
  | "arrowForward"
  | "arrowForwardIos"
  | "arrowOutward"
  | "arrowSplit"
  | "arrowUpward"
  | "aspectRatio"
  | "assignment"
  | "attachMoney"
  | "autoAwesome"
  | "autoStories"
  | "autorenew"
  | "avatar"
  | "backgroundReplace"
  | "backspace"
  | "bell"
  | "block"
  | "bolt"
  | "book"
  | "bookmark"
  | "bookmarkSpark"
  | "brush"
  | "building"
  | "calendar"
  | "calendarMonth"
  | "cancel"
  | "canvas"
  | "cast"
  | "celebration"
  | "chatPasteGo"
  | "chatSpark2"
  | "check"
  | "checkBox"
  | "checkBoxOutlineBlank"
  | "checkCircle"
  | "checklist"
  | "checkroom"
  | "checkSmall"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "chevronRightAlt"
  | "chevronUp"
  | "clock"
  | "close"
  | "cloud"
  | "cloudDone"
  | "cloudOff"
  | "code"
  | "codeBlocks"
  | "codeOff"
  | "codeXml"
  | "collapseAll"
  | "collapseEnd"
  | "compareArrows"
  | "compass"
  | "contacts"
  | "contrast"
  | "copy"
  | "creditCard"
  | "crop169"
  | "crop916"
  | "cropFree"
  | "cropLandscape"
  | "cropPortrait"
  | "cropSquare"
  | "darkMode"
  | "dashboard"
  | "database"
  | "delete"
  | "designServices"
  | "desktopWindows"
  | "devices"
  | "directionsCar"
  | "directionsRun"
  | "directionsTransit"
  | "directionsWalk"
  | "docs"
  | "domain"
  | "doNotDisturbOn"
  | "download"
  | "draw"
  | "edit"
  | "editPrompt"
  | "editRectangle"
  | "editSquare"
  | "encrypted"
  | "enterprise"
  | "enterpriseOff"
  | "error"
  | "event"
  | "expandAll"
  | "explore"
  | "extension"
  | "ExternalLink"
  | "favorite"
  | "features"
  | "fileExport"
  | "filter"
  | "filterAlt"
  | "filterList"
  | "finance"
  | "financeMode"
  | "fitnessCenter"
  | "flag"
  | "flight"
  | "floatLandscape2"
  | "folder"
  | "folderOpen"
  | "formatBold"
  | "formatItalic"
  | "formatListBulleted"
  | "formatListNumbered"
  | "formatUnderlined"
  | "forward10"
  | "function"
  | "genMedia"
  | "gif2"
  | "globe"
  | "grid"
  | "grocery"
  | "group"
  | "groups"
  | "headset"
  | "health"
  | "healthAndSafety"
  | "helpOutline"
  | "hideImage"
  | "hiking"
  | "home"
  | "homeStorage"
  | "hotel"
  | "hourglassEmpty"
  | "imageEditAuto"
  | "inbox"
  | "info"
  | "inkEraser"
  | "keyboard"
  | "label"
  | "language"
  | "lassoSelect"
  | "layers"
  | "lightbulb"
  | "lightMode"
  | "link"
  | "linkOff"
  | "localCafe"
  | "localFireDepartment"
  | "localHospital"
  | "localShipping"
  | "locationOn"
  | "lock"
  | "mail"
  | "map"
  | "markChatRead"
  | "markChatUnread"
  | "matchCase"
  | "megaphone"
  | "menu"
  | "menuBook"
  | "mic"
  | "micAlert"
  | "micOff"
  | "mobile3"
  | "mobileChat"
  | "modeAuto"
  | "mood"
  | "moreHoriz"
  | "moreVert"
  | "musicAudio"
  | "musicNote2"
  | "networkNode"
  | "newReleases"
  | "note"
  | "notes"
  | "noteStack"
  | "openInBrowser"
  | "openInNew"
  | "package"
  | "palette"
  | "park"
  | "pause"
  | "pauseCircle"
  | "person"
  | "personAlert"
  | "phone"
  | "photo"
  | "photoCamera"
  | "photoLibrary"
  | "photoPrints"
  | "picture"
  | "pin"
  | "place"
  | "play"
  | "playArrow"
  | "playCircle"
  | "plug"
  | "pottedPlant"
  | "progressActivity"
  | "provisional"
  | "psychology"
  | "public"
  | "ramenDining"
  | "recordVoiceOver"
  | "redo"
  | "refresh"
  | "remove"
  | "repeat"
  | "replay"
  | "replay10"
  | "report"
  | "restaurant"
  | "rocketLaunch"
  | "route"
  | "scale"
  | "scheduleAuto"
  | "science"
  | "screenShare"
  | "screensaverAuto"
  | "screenshotRegion"
  | "search"
  | "searchActivity"
  | "selectWindow2"
  | "selfImprovement"
  | "sell"
  | "send"
  | "settings"
  | "settingsAlt"
  | "share"
  | "share2"
  | "shield"
  | "shoeCleats"
  | "shoppingBag"
  | "showChart"
  | "shuffle"
  | "sideNav"
  | "skillet"
  | "skipNext"
  | "skipPrevious"
  | "sliders"
  | "smartphone"
  | "sms"
  | "spa"
  | "spoke"
  | "sportsCricket"
  | "sportsEsports"
  | "sportsSoccer"
  | "star"
  | "stickyNote"
  | "stop"
  | "stopCircle"
  | "storefront"
  | "subdirectoryArrowRight"
  | "subtitles"
  | "subtitlesOff"
  | "sync"
  | "target"
  | "teamDashboard"
  | "terminal"
  | "terrain"
  | "timeline"
  | "travelExplore"
  | "trendingDown"
  | "trendingFlat"
  | "trendingUp"
  | "trophy"
  | "tts"
  | "undo"
  | "unfoldLess"
  | "unfoldMore"
  | "unlock"
  | "unpin"
  | "upload"
  | "users"
  | "verifiedUser"
  | "visibility"
  | "visibilityOff"
  | "voiceOverOff"
  | "voiceSelection"
  | "volumeOff"
  | "volumeUp"
  | "wallet"
  | "warning"
  | "wbSunny"
  | "webTraffic"
  | "weekend"
  | "widgets"
  | "wifiOff"
  | "work"
  | "zoomIn"
  | "zoomOut";

/**
 * Augmentable interface for application-registered custom icons:
 * ```ts
 * declare module "@ghchinoy/lustrous-lit/components/lustrous-icon" {
 *   interface LustrousCustomIconMap {
 *     webhook: true;
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LustrousCustomIconMap {}

export type LustrousIconName = LustrousCoreIconName | Extract<keyof LustrousCustomIconMap, string> | (string & {});

export interface LustrousCustomIconDefinition {
  /** Inner SVG shape primitives on a `0 0 24 24` viewBox (drawn with `currentColor` stroke unless overridden). */
  readonly paths: SVGTemplateResult;
  /** Whether the icon should mirror horizontally in `dir="rtl"`. @default false */
  readonly directional?: boolean;
}

const customIcons = new Map<string, LustrousCustomIconDefinition>();
const customDirectionalIcons = new Set<string>();

/**
 * Registers custom icons into the Lustrous runtime icon registry so they work
 * seamlessly in `<lustrous-icon>`, `renderIcon()`, `<lustrous-button icon="...">`,
 * `<lustrous-sidebar-item icon="...">`, and all other Lustrous components.
 */
export function registerLustrousIcons(icons: Readonly<Record<string, LustrousCustomIconDefinition>>): void {
  for (const [name, def] of Object.entries(icons)) {
    customIcons.set(name, def);
    if (def.directional) customDirectionalIcons.add(name);
    else customDirectionalIcons.delete(name);
  }
}

/** Clears custom registered icons (intended for unit tests). */
export function clearCustomLustrousIcons(): void {
  customIcons.clear();
  customDirectionalIcons.clear();
}

function renderCorePaths(name: string): SVGTemplateResult {
  switch (name) {
    case "activity":
      return svg`<polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />`;
    case "add":
      return svg`<line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />`;
    case "addImage":
      return svg`<path d="M19 11V5.5A2 2 0 0 0 17 3.5H5.5a2 2 0 0 0-2 2V17a2 2 0 0 0 2 2H11" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m3.5 15.5 4.5-4.5 3.5 3.5" /><path d="M17.5 14v6M14.5 17h6" />`;
    case "archive":
      return svg`<rect x="3.5" y="4" width="17" height="4.5" rx="1" /><path d="M5 8.5v10A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-10" /><path d="M10 12.5h4" />`;
    case "arrowBack":
      return svg`<line x1="19.5" y1="12" x2="5" y2="12" /><polyline points="11 6 5 12 11 18" />`;
    case "arrowCircleDown":
      return svg`<circle cx="12" cy="12" r="9" /><line x1="12" y1="7.5" x2="12" y2="16" /><polyline points="8.5 12.5 12 16 15.5 12.5" />`;
    case "arrowDownward":
      return svg`<line x1="12" y1="4.5" x2="12" y2="19" /><polyline points="6 13 12 19 18 13" />`;
    case "arrowDropDown":
      return svg`<polygon points="7.5 10 12 14.5 16.5 10" />`;
    case "arrowForward":
      return svg`<line x1="4.5" y1="12" x2="19" y2="12" /><polyline points="13 6 19 12 13 18" />`;
    case "arrowForwardIos":
      return svg`<polyline points="8 3.5 16.5 12 8 20.5" />`;
    case "arrowOutward":
    case "ExternalLink":
      return svg`<line x1="6.5" y1="17.5" x2="17.5" y2="6.5" /><polyline points="8 6.5 17.5 6.5 17.5 16" />`;
    case "arrowUpward":
      return svg`<line x1="12" y1="19.5" x2="12" y2="5" /><polyline points="6 11 12 5 18 11" />`;
    case "aspectRatio":
      return svg`<rect x="3" y="5" width="18" height="14" rx="2" /><polyline points="6.5 11.5 6.5 8.5 9.5 8.5" /><polyline points="17.5 12.5 17.5 15.5 14.5 15.5" />`;
    case "attachMoney":
      return svg`<path d="M12 3.5v17" /><path d="M16 7.5c-.6-1.4-2.1-2.3-4-2.3-2.4 0-4 1.3-4 3.1 0 4.2 8 2.3 8 6.6 0 1.8-1.7 3.1-4 3.1-2 0-3.6-1-4.2-2.6" />`;
    case "avatar":
    case "person":
      return svg`<circle cx="12" cy="8" r="4" /><path d="M4.5 20.5v-1a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1" />`;
    case "bell":
      return svg`<path d="M18 8.5a6 6 0 0 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14.5 18 8.5z" /><path d="M10 19a2 2 0 0 0 4 0" />`;
    case "bolt":
      return svg`<polygon points="13 3 5.5 13.5 11.5 13.5 10.5 21 18.5 10.5 12.5 10.5" />`;
    case "book":
      return svg`<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />`;
    case "bookmark":
      return svg`<path d="M6 4h12a1 1 0 0 1 1 1v15.5l-7-4-7 4V5a1 1 0 0 1 1-1z" />`;
    case "brush":
      return svg`<path d="M9.5 14.5 18.8 5.2a2.1 2.1 0 0 1 3 3L12.5 17.5" /><path d="M9.5 14.5a3.5 3.5 0 0 0-5 3.2c0 1.2-.8 2-1.5 2.3 1.4.5 3.2.5 4.5-.5a3.5 3.5 0 0 0 2-5z" />`;
    case "building":
      return svg`<rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3" />`;
    case "calendar":
    case "event":
      return svg`<rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9.5h16M8.5 3v4M15.5 3v4" /><rect x="13" y="13" width="3.5" height="3.5" rx="0.5" />`;
    case "cancel":
      return svg`<circle cx="12" cy="12" r="9" /><line x1="9" y1="9" x2="15" y2="15" /><line x1="15" y1="9" x2="9" y2="15" />`;
    case "check":
      return svg`<polyline points="20 6 9 17 4 12" />`;
    case "checkBox":
      return svg`<rect x="4" y="4" width="16" height="16" rx="2.5" /><polyline points="8 12 11 15 16.5 9.5" />`;
    case "checkBoxOutlineBlank":
      return svg`<rect x="4" y="4" width="16" height="16" rx="2.5" />`;
    case "checkCircle":
      return svg`<circle cx="12" cy="12" r="9" /><polyline points="16 9.5 10.5 15 8 12.5" />`;
    case "checkSmall":
      return svg`<polyline points="17 8.5 10.5 15 7 11.5" />`;
    case "chevronDown":
      return svg`<polyline points="6 9 12 15 18 9" />`;
    case "chevronLeft":
      return svg`<polyline points="15 6 9 12 15 18" />`;
    case "chevronRight":
      return svg`<polyline points="9 6 15 12 9 18" />`;
    case "chevronRightAlt":
      return svg`<polyline points="10 7 15 12 10 17" />`;
    case "chevronUp":
      return svg`<polyline points="18 15 12 9 6 15" />`;
    case "clock":
      return svg`<circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" />`;
    case "close":
      return svg`<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />`;
    case "cloud":
      return svg`<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1 0 9z" />`;
    case "cloudDone":
      return svg`<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1 0 9z" /><polyline points="9.5 13.5 11.5 15.5 15 12" />`;
    case "cloudOff":
      return svg`<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1 0 9z" /><line x1="4" y1="4" x2="20" y2="20" />`;
    case "code":
      return svg`<polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />`;
    case "codeOff":
      return svg`<polyline points="8 7 3 12 8 17" /><polyline points="16 7 21 12 16 17" /><line x1="4" y1="3" x2="20" y2="21" />`;
    case "compass":
    case "explore":
      return svg`<circle cx="12" cy="12" r="9" /><polygon points="16.2 7.8 14 14 7.8 16.2 10 10" />`;
    case "contrast":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor" stroke="none" />`;
    case "copy":
      return svg`<rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />`;
    case "cropLandscape":
      return svg`<rect x="3.5" y="6" width="17" height="12" rx="2" />`;
    case "cropPortrait":
      return svg`<rect x="6" y="3.5" width="12" height="17" rx="2" />`;
    case "cropSquare":
      return svg`<rect x="4.5" y="4.5" width="15" height="15" rx="2" />`;
    case "darkMode":
      return svg`<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />`;
    case "database":
      return svg`<ellipse cx="12" cy="6" rx="7.5" ry="2.5" /><path d="M4.5 6v12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V6" /><path d="M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" />`;
    case "delete":
      return svg`<polyline points="4.5 6.5 19.5 6.5" /><path d="M8.5 6.5V4.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v2" /><path d="M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13" /><line x1="10" y1="11" x2="10" y2="16.5" /><line x1="14" y1="11" x2="14" y2="16.5" />`;
    case "devices":
      return svg`<path d="M4 16V6.5A1.5 1.5 0 0 1 5.5 5h12A1.5 1.5 0 0 1 19 6.5V8" /><path d="M2.5 19h11" /><rect x="16" y="10" width="5.5" height="9" rx="1.25" />`;
    case "docs":
      return svg`<rect x="4.5" y="3" width="15" height="18" rx="2" /><line x1="8" y1="8" x2="16" y2="8" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="8" y1="16" x2="13" y2="16" />`;
    case "domain":
      return svg`<path d="M3.5 20.5V4.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v16" /><path d="M12.5 8.5h7a1 1 0 0 1 1 1v11" /><line x1="2.5" y1="20.5" x2="21.5" y2="20.5" /><path d="M7 7.5h2M7 11.5h2M7 15.5h2M15.5 12.5h2M15.5 16.5h2" />`;
    case "download":
      return svg`<line x1="12" y1="4" x2="12" y2="15.5" /><polyline points="7.5 11 12 15.5 16.5 11" /><path d="M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" />`;
    case "draw":
    case "edit":
      return svg`<path d="M4 20h4L18.5 9.5a2.12 2.12 0 0 0-3-3L5 17z" /><line x1="14" y1="8" x2="17" y2="11" />`;
    case "encrypted":
      return svg`<path d="M12 3 4.5 6v5.5c0 4.7 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.8 7.5-9.5V6z" /><rect x="9" y="11" width="6" height="5" rx="1" /><path d="M10 11V9.5a2 2 0 0 1 4 0V11" />`;
    case "error":
      return svg`<circle cx="12" cy="12" r="9" /><line x1="12" y1="7.5" x2="12" y2="12.75" /><circle cx="12" cy="16.25" r="0.85" fill="currentColor" stroke="none" />`;
    case "extension":
      return svg`<path d="M5 8.5a1.5 1.5 0 0 1 1.5-1.5H10V6a2 2 0 1 1 4 0v1h3.5A1.5 1.5 0 0 1 19 8.5V12h-1a2 2 0 1 0 0 4h1v3.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-3.5h1a2 2 0 1 0 0-4H5z" />`;
    case "favorite":
      return svg`<path d="M12 20.2 4.9 13.4a4.8 4.8 0 0 1 6.8-6.8L12 6.9l.3-.3a4.8 4.8 0 0 1 6.8 6.8z" />`;
    case "features":
      return svg`<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><circle cx="17" cy="7" r="3.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><path d="M17 13.5v7M13.5 17h7" />`;
    case "filter":
    case "filterAlt":
      return svg`<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z" />`;
    case "filterList":
      return svg`<line x1="4" y1="7" x2="20" y2="7" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="10" y1="17" x2="14" y2="17" />`;
    case "finance":
      return svg`<line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />`;
    case "flag":
      return svg`<path d="M5.5 21V4" /><path d="M5.5 4.5h11l-2 4 2 4h-11" />`;
    case "folder":
      return svg`<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />`;
    case "folderOpen":
      return svg`<path d="M3.5 18.5V6A1.5 1.5 0 0 1 5 4.5h4.5l2 2.5H19A1.5 1.5 0 0 1 20.5 8.5V10" /><path d="M3.5 18.5L6 11h16l-2.5 7.5z" />`;
    case "formatBold":
      return svg`<path d="M7.5 4.5h6a3.75 3.75 0 0 1 0 7.5h-6V4.5z" /><path d="M7.5 12h7a4 4 0 0 1 0 8h-7v-8z" />`;
    case "formatItalic":
      return svg`<line x1="10" y1="4.5" x2="18" y2="4.5" /><line x1="6" y1="19.5" x2="14" y2="19.5" /><line x1="14.5" y1="4.5" x2="9.5" y2="19.5" />`;
    case "formatListBulleted":
      return svg`<circle cx="5" cy="6.5" r="1.2" fill="currentColor" stroke="none" /><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="5" cy="17.5" r="1.2" fill="currentColor" stroke="none" /><line x1="9.5" y1="6.5" x2="20" y2="6.5" /><line x1="9.5" y1="12" x2="20" y2="12" /><line x1="9.5" y1="17.5" x2="20" y2="17.5" />`;
    case "formatListNumbered":
      return svg`<line x1="10" y1="6.5" x2="20" y2="6.5" /><line x1="10" y1="12" x2="20" y2="12" /><line x1="10" y1="17.5" x2="20" y2="17.5" /><path d="M4.5 5.2h1.3v3.6M4.3 8.8h2" /><path d="M4.2 10.8h2a1 1 0 0 1 0 1.6l-2 1.6h2.3" /><path d="M4.2 16h2a.9.9 0 0 1 0 1.5.9.9 0 0 1 0 1.5h-2" />`;
    case "formatUnderlined":
      return svg`<path d="M7 4.5v6.5a5 5 0 0 0 10 0V4.5" /><line x1="5" y1="19.5" x2="19" y2="19.5" />`;
    case "globe":
    case "language":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z" />`;
    case "grid":
      return svg`<rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" />`;
    case "group":
    case "users":
      return svg`<circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" /><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6" /><path d="M18.5 14.3a5 5 0 0 1 3 4.7v1" />`;
    case "groups":
      return svg`<circle cx="12" cy="7.5" r="2.75" /><path d="M7.5 19v-1.5a4.5 4.5 0 0 1 9 0V19" /><circle cx="5.5" cy="9.5" r="2" /><path d="M2.5 19v-1a3 3 0 0 1 3-3" /><circle cx="18.5" cy="9.5" r="2" /><path d="M21.5 19v-1a3 3 0 0 0-3-3" />`;
    case "headset":
      return svg`<path d="M3 18v-6a9 9 0 0 1 18 0v6" /><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />`;
    case "helpOutline":
      return svg`<circle cx="12" cy="12" r="9" /><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4" /><circle cx="12" cy="16.75" r="0.85" fill="currentColor" stroke="none" />`;
    case "hideImage":
      return svg`<path d="M20.5 16.5V6a2 2 0 0 0-2-2H8" /><path d="M4.5 4.9A2 2 0 0 0 3.5 6.7V18a2 2 0 0 0 2 2h11.3a2 2 0 0 0 1.8-1" /><path d="M3.5 16l4.5-4.5 3 3" /><line x1="3" y1="3" x2="21" y2="21" />`;
    case "home":
      return svg`<path d="M4 10.5 12 3.5l8 7V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />`;
    case "hourglassEmpty":
      return svg`<path d="M7 3.5h10M7 20.5h10" /><path d="M8 3.5v3a4 4 0 0 0 1.6 3.2L12 12l2.4-2.3A4 4 0 0 0 16 6.5v-3" /><path d="M8 20.5v-3a4 4 0 0 1 1.6-3.2L12 12l2.4 2.3a4 4 0 0 1 1.6 3.2v3" />`;
    case "info":
      return svg`<circle cx="12" cy="12" r="9" /><line x1="12" y1="16" x2="12" y2="11.5" /><circle cx="12" cy="8.25" r="0.85" fill="currentColor" stroke="none" />`;
    case "keyboard":
      return svg`<rect x="2.5" y="5.5" width="19" height="13" rx="2" /><path d="M6.5 9.5h1M10 9.5h1M13.5 9.5h1M17 9.5h.5M6.5 12.5h1M10 12.5h1M13.5 12.5h1M17 12.5h.5M8 15.5h8" />`;
    case "label":
      return svg`<path d="M3.5 7A1.5 1.5 0 0 1 5 5.5h10a1.5 1.5 0 0 1 1.2.6l4.3 5.9-4.3 5.9a1.5 1.5 0 0 1-1.2.6H5A1.5 1.5 0 0 1 3.5 17z" />`;
    case "layers":
      return svg`<polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 12 12 17 22 12" /><polyline points="2 17 12 22 22 17" />`;
    case "lightbulb":
      return svg`<path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5V16c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />`;
    case "lightMode":
      return svg`<circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />`;
    case "link":
      return svg`<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />`;
    case "locationOn":
    case "place":
      return svg`<path d="M12 21.5s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11.5-6.5 11.5z" /><circle cx="12" cy="10" r="2.5" />`;
    case "lock":
      return svg`<rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />`;
    case "mail":
      return svg`<rect x="3" y="5" width="18" height="14" rx="2" /><polyline points="3.5 6 12 12.5 20.5 6" />`;
    case "megaphone":
      return svg`<path d="m3 11 18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />`;
    case "menu":
      return svg`<line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" />`;
    case "menuBook":
      return svg`<path d="M12 6.5C10.5 5.3 8.3 4.5 6 4.5c-1.1 0-2.1.2-3 .5v13c.9-.3 1.9-.5 3-.5 2.3 0 4.5.8 6 2" /><path d="M12 6.5c1.5-1.2 3.7-2 6-2 1.1 0 2.1.2 3 .5v13c-.9-.3-1.9-.5-3-.5-2.3 0-4.5.8-6 2V6.5z" />`;
    case "mic":
      return svg`<rect x="9" y="3" width="6" height="11.5" rx="3" /><path d="M6 11.5a6 6 0 0 0 12 0" /><path d="M12 17.5V21" />`;
    case "micOff":
      return svg`<path d="M15 10.5V6a3 3 0 0 0-5.6-1.5" /><path d="M9 9v2.5a3 3 0 0 0 4.6 2.5" /><path d="M18 11.5a6 6 0 0 1-.7 2.8M6 11.5a6 6 0 0 0 9.4 4.9" /><path d="M12 17.5V21" /><line x1="4" y1="4" x2="20" y2="20" />`;
    case "modeAuto":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M9 16l3-8 3 8" /><line x1="10" y1="13.5" x2="14" y2="13.5" />`;
    case "moreHoriz":
      return svg`<circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />`;
    case "moreVert":
      return svg`<circle cx="12" cy="5.5" r="1.4" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="12" cy="18.5" r="1.4" fill="currentColor" stroke="none" />`;
    case "networkNode":
      return svg`<circle cx="18" cy="5" r="2.75" /><circle cx="6" cy="12" r="2.75" /><circle cx="18" cy="19" r="2.75" /><line x1="8.5" y1="13.4" x2="15.5" y2="17.6" /><line x1="15.5" y1="6.4" x2="8.5" y2="10.6" />`;
    case "newReleases":
      return svg`<polygon points="12 2.5 14.7 4.7 18.2 4.3 19.3 7.7 21.5 10.3 20.1 13.5 21.1 16.9 17.8 18.3 16.4 21.5 12.9 20.5 9.7 21.5 7.1 19.3 3.7 18.2 4.3 14.7 2.5 12 4.7 9.3 4.3 5.8 7.7 4.7 9.7 2.5 12 4.2" /><line x1="12" y1="8" x2="12" y2="13" /><circle cx="12" cy="16" r="0.95" fill="currentColor" stroke="none" />`;
    case "note":
      return svg`<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="13" y2="17" />`;
    case "notes":
      return svg`<line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="14" y2="17" />`;
    case "openInNew":
      return svg`<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />`;
    case "package":
      return svg`<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.3 7 12 12 20.7 7" /><line x1="12" y1="22" x2="12" y2="12" />`;
    case "palette":
      return svg`<path d="M12 3a9 9 0 0 0 0 18 1.8 1.8 0 0 0 1.8-1.8c0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1a1.8 1.8 0 0 1 1.8-1.8H16a5 5 0 0 0 5-5c0-4-4-7.1-9-7.1z" /><circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="10" cy="7.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="14.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="16.8" cy="11" r="1.1" fill="currentColor" stroke="none" />`;
    case "pause":
      return svg`<line x1="9" y1="6" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="18" />`;
    case "pauseCircle":
      return svg`<circle cx="12" cy="12" r="9" /><line x1="10" y1="9" x2="10" y2="15" /><line x1="14" y1="9" x2="14" y2="15" />`;
    case "personAlert":
      return svg`<circle cx="9.5" cy="8" r="3.75" /><path d="M3 20v-1a4.75 4.75 0 0 1 4.75-4.75h3.5A4.75 4.75 0 0 1 16 19v1" /><line x1="19.5" y1="7.5" x2="19.5" y2="12.5" /><circle cx="19.5" cy="15.75" r="0.95" fill="currentColor" stroke="none" />`;
    case "phone":
      return svg`<path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z" />`;
    case "photo":
    case "picture":
      return svg`<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><circle cx="9" cy="9" r="1.75" /><path d="m3.5 17 5-5 4 4 2.5-2.5 5.5 5.5" />`;
    case "photoCamera":
      return svg`<path d="M20.5 19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V8.5A1.5 1.5 0 0 1 5 7h2.5L9 4.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5z" /><circle cx="12" cy="13.5" r="3.5" />`;
    case "photoLibrary":
      return svg`<rect x="7" y="3.5" width="13.5" height="13.5" rx="2" /><path d="M3.5 7.5V19A1.5 1.5 0 0 0 5 20.5h11.5" /><path d="m9.5 14 3-3.5 2.5 2.8 2-2.3 2 3" />`;
    case "pin":
      return svg`<path d="M9 3.5h6l-1 5.5 3.5 3.5v1.5h-11V12.5L10 9z" /><line x1="12" y1="14" x2="12" y2="20.5" />`;
    case "play":
    case "playArrow":
      return svg`<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10-6.5a1 1 0 0 0 0-1.72l-10-6.5A1 1 0 0 0 8 5.5z" />`;
    case "playCircle":
      return svg`<circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l5.5-3.5z" />`;
    case "plug":
      return svg`<path d="M12 22v-5M9 8V2M15 8V2" /><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />`;
    case "progressActivity":
      return svg`<path d="M21 12a9 9 0 1 1-9-9" />`;
    case "provisional":
      return svg`<circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />`;
    case "redo":
      return svg`<polyline points="16 5 20 9 16 13" /><path d="M20 9H10a5.5 5.5 0 0 0 0 11h5" />`;
    case "refresh":
      return svg`<polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />`;
    case "remove":
      return svg`<line x1="5" y1="12" x2="19" y2="12" />`;
    case "replay":
      return svg`<polyline points="12.5 2.5 9 5.5 12.5 8.5" /><path d="M9 5.5h3a7 7 0 1 1-6.5 4.4" />`;
    case "rocketLaunch":
      return svg`<path d="M14.5 9.5c3-3 5.5-5.5 5.5-5.5s-2.5 2.5-5.5 5.5" /><path d="M12 15 9 12c2.2-4.5 6-7.5 11-8-.5 5-3.5 8.8-8 11z" /><path d="M9 12 5.5 13 4 15.5l3.5.5M12 15l-1 3.5-2.5 1.5-.5-3.5" /><path d="M5.5 18.5c-1 1-1.5 2-1.5 2s1-.5 2-1.5" />`;
    case "route":
      return svg`<circle cx="6" cy="18.5" r="2.5" /><circle cx="18" cy="5.5" r="2.5" /><path d="M8.5 18.5H16a3 3 0 0 0 0-6.5H8a3 3 0 0 1 0-6.5h7.5" />`;
    case "scale":
      return svg`<line x1="12" y1="3" x2="12" y2="21" /><path d="M5 7h14" /><path d="M5 7 2.5 13h5L5 7Z" /><path d="M19 7l-2.5 6h5L19 7Z" /><line x1="8" y1="21" x2="16" y2="21" />`;
    case "science":
      return svg`<path d="M9.5 3.5h5M10.5 3.5v6L5.2 18.2A1.5 1.5 0 0 0 6.5 20.5h11a1.5 1.5 0 0 0 1.3-2.3L13.5 9.5v-6" /><path d="M7.5 15h9" />`;
    case "search":
      return svg`<circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16" y2="16" />`;
    case "sell":
      return svg`<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7z" /><circle cx="8" cy="8" r="1.5" />`;
    case "send":
      return svg`<path d="M3.5 19.5 20.5 12 3.5 4.5 6.5 12z" /><line x1="6.5" y1="12" x2="13.5" y2="12" />`;
    case "settings":
    case "settingsAlt":
      return svg`<circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09c-.74.02-1.25.44-1.51 1z" />`;
    case "share":
      return svg`<circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M8.5 6h7M7.3 8.2l3.4 7.6M16.7 8.2l-3.4 7.6" />`;
    case "share2":
      return svg`<path d="M12 15V3.5" /><polyline points="7.5 8 12 3.5 16.5 8" /><path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1" />`;
    case "shield":
      return svg`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />`;
    case "shuffle":
      return svg`<polyline points="16 4 20 4 20 8" /><line x1="4" y1="20" x2="20" y2="4" /><polyline points="20 16 20 20 16 20" /><line x1="14.5" y1="14.5" x2="20" y2="20" /><line x1="4" y1="4" x2="9.5" y2="9.5" />`;
    case "sideNav":
    case "collapseEnd":
      return svg`<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><line x1="9.5" y1="4.5" x2="9.5" y2="19.5" />`;
    case "skipNext":
      return svg`<polygon points="5.5 6 14.5 12 5.5 18" /><line x1="18" y1="6" x2="18" y2="18" />`;
    case "skipPrevious":
      return svg`<line x1="6" y1="6" x2="6" y2="18" /><polygon points="18.5 6 9.5 12 18.5 18" />`;
    case "sliders":
      return svg`<line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="9" cy="6" r="2" fill="var(--lustrous-color-surface-bright)" /><circle cx="15" cy="12" r="2" fill="var(--lustrous-color-surface-bright)" /><circle cx="10" cy="18" r="2" fill="var(--lustrous-color-surface-bright)" />`;
    case "star":
      return svg`<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />`;
    case "stop":
      return svg`<rect x="6" y="6" width="12" height="12" rx="2" />`;
    case "subdirectoryArrowRight":
      return svg`<path d="M6 4v8.5a2.5 2.5 0 0 0 2.5 2.5H19" /><polyline points="15 11 19 15 15 19" />`;
    case "subtitles":
      return svg`<rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M7 12.5h3M12.5 12.5H17M7 16h7M16.5 16h.5" />`;
    case "sync":
      return svg`<path d="M19.5 12a7.5 7.5 0 0 1-12.9 5.2" /><path d="M4.5 12a7.5 7.5 0 0 1 12.9-5.2" /><polyline points="17.5 3 17.5 7 13.5 7" /><polyline points="6.5 21 6.5 17 10.5 17" />`;
    case "target":
      return svg`<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.25" fill="currentColor" />`;
    case "terminal":
      return svg`<rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="m7.5 9.5 3 2.5-3 2.5" /><path d="M12.5 14.5h4" />`;
    case "timeline":
      return svg`<circle cx="4.5" cy="16.5" r="1.75" /><circle cx="9.5" cy="11" r="1.75" /><circle cx="14.5" cy="15" r="1.75" /><circle cx="19.5" cy="8" r="1.75" /><line x1="5.7" y1="15.2" x2="8.3" y2="12.3" /><line x1="10.9" y1="12.1" x2="13.1" y2="13.9" /><line x1="15.5" y1="13.6" x2="18.5" y2="9.4" />`;
    case "trendingDown":
      return svg`<polyline points="3 7 9.5 13.5 13.5 9.5 21 17" /><polyline points="15 17 21 17 21 11" />`;
    case "trendingFlat":
      return svg`<line x1="3" y1="12" x2="20" y2="12" /><polyline points="16 8 20 12 16 16" />`;
    case "trendingUp":
      return svg`<polyline points="3 17 9.5 10.5 13.5 14.5 21 7" /><polyline points="15 7 21 7 21 13" />`;
    case "undo":
      return svg`<polyline points="8 5 4 9 8 13" /><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9" />`;
    case "unlock":
      return svg`<rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.8" /><circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />`;
    case "unpin":
      return svg`<path d="M9 3.5h6l-1 5.5 3.5 3.5v1.5h-11V12.5L10 9z" /><line x1="12" y1="14" x2="12" y2="20.5" /><line x1="4" y1="4" x2="20" y2="20" />`;
    case "upload":
      return svg`<line x1="12" y1="15.5" x2="12" y2="4" /><polyline points="7.5 8.5 12 4 16.5 8.5" /><path d="M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" />`;
    case "verifiedUser":
      return svg`<path d="M12 3 4.5 6v5.5c0 4.7 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.8 7.5-9.5V6z" /><polyline points="8.5 12 11 14.5 15.5 10" />`;
    case "visibility":
      return svg`<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />`;
    case "visibilityOff":
      return svg`<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /><line x1="4" y1="4" x2="20" y2="20" />`;
    case "volumeOff":
      return svg`<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" /><path d="m16 9.5 5 5M21 9.5l-5 5" />`;
    case "volumeUp":
      return svg`<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />`;
    case "warning":
      return svg`<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><circle cx="12" cy="17" r="0.85" fill="currentColor" stroke="none" />`;
    case "wifiOff":
      return svg`<path d="M2.5 9a15 15 0 0 1 19 0M6 12.5a10 10 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0" /><circle cx="12" cy="19.25" r="1" fill="currentColor" stroke="none" /><line x1="4" y1="4" x2="20" y2="20" />`;
    case "work":
      return svg`<rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17" />`;
    case "arrowSplit":
      return svg`<path d="M4 12h6l4-5h6M10 12l4 5h6m-2.5-12.5 2.5 2.5-2.5 2.5m0 5 2.5 2.5-2.5 2.5" />`;
    case "assignment":
      return svg`<rect x="5" y="4.5" width="14" height="16.5" rx="2" /><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0M8.5 10.5h7m-7 3.5h7m-7 3.5H13" />`;
    case "autorenew":
      return svg`<path d="M18.5 8.5A7 7 0 0 0 6.3 7.9M6 4.5v3.8h3.8M5.5 15.5a7 7 0 0 0 12.2.6M18 19.5v-3.8h-3.8" />`;
    case "backspace":
      return svg`<path d="M20 6H9.2a1.8 1.8 0 0 0-1.4.7L3.5 12l4.3 5.3a1.8 1.8 0 0 0 1.4.7H20a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 20 6Zm-8 3.5 5 5m0-5-5 5" />`;
    case "bookmarkSpark":
      return svg`<path d="M13.5 4H7a2 2 0 0 0-2 2v14l6-3.5 6 3.5v-8.5" /><path d="M18.5 3c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8z" fill="currentColor" stroke="none" />`;
    case "chatPasteGo":
      return svg`<path d="M19 11V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12l3.5-3H11m3 2h6.5m-2.5-2.5 2.5 2.5-2.5 2.5" />`;
    case "chatSpark2":
      return svg`<path d="M13 4.5H5.5a2 2 0 0 0-2 2v13l3.5-3h10a2 2 0 0 0 2-2V11" /><path d="M18.5 3c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8z" fill="currentColor" stroke="none" />`;
    case "codeBlocks":
      return svg`<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="m10 9.5-2.5 2.5L10 14.5m4-5 2.5 2.5-2.5 2.5" />`;
    case "compareArrows":
      return svg`<path d="M16 9H4m3.5-3.5L4 9l3.5 3.5M8 15h12m-3.5-3.5L20 15l-3.5 3.5" />`;
    case "contacts":
      return svg`<rect x="4" y="3.5" width="16" height="17" rx="2" /><circle cx="12" cy="10" r="2.5" /><path d="M7.5 17a4.8 4.8 0 0 1 9 0" />`;
    case "forward10":
      return svg`<path d="M12 5a7.5 7.5 0 1 0 7.2 5.4M12 2.5 14.8 5 12 7.5m-2.5 3V15" /><rect x="12" y="10.5" width="2.8" height="4.5" rx="1.4" />`;
    case "health":
      return svg`<path d="M12 20.2S4 15 4 9.3A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8 2.9c0 5.7-8 10.9-8 10.9ZM9 12h1.8l1-2 1.2 4 1-2H15" />`;
    case "lassoSelect":
      return svg`<ellipse cx="12" cy="10.5" rx="8" ry="5.5" stroke-dasharray="3 2.5" /><circle cx="9.5" cy="16" r="2" /><path d="M9.5 18c0 1.4-1 2.4-2.4 2.4" />`;
    case "markChatRead":
      return svg`<path d="M19 11V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12l3.5-3H11m3 1.5 2.2 2.2 4.3-4.4" />`;
    case "markChatUnread":
      return svg`<path d="M13.5 4H5a2 2 0 0 0-2 2v12l3.5-3H17a2 2 0 0 0 2-2v-2.5" /><circle cx="18" cy="6" r="2.5" />`;
    case "public":
      return svg`<circle cx="12" cy="12" r="8.5" /><ellipse cx="12" cy="12" rx="3.8" ry="8.5" /><path d="M3.6 12h16.8" />`;
    case "recordVoiceOver":
      return svg`<circle cx="9" cy="9" r="3.25" /><path d="M3.5 19a5.8 5.8 0 0 1 11 0M15.8 7.5a3.8 3.8 0 0 1 0 5m2.5-7.3a7 7 0 0 1 0 9.6" />`;
    case "replay10":
      return svg`<path d="M12 5a7.5 7.5 0 1 1-7.2 5.4M12 2.5 9.2 5 12 7.5m-2.5 3V15" /><rect x="12" y="10.5" width="2.8" height="4.5" rx="1.4" />`;
    case "searchActivity":
      return svg`<circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.2 15.2 4.8 4.8M7.5 10.5h1.4l1-2.2 1.4 4.4 1-2.2h1.2" />`;
    case "smartphone":
      return svg`<rect x="6.5" y="2.5" width="11" height="19" rx="2" /><path d="M10.5 18.5h3" />`;
    case "sms":
      return svg`<path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-5 3v-14a2 2 0 0 1 2-2Z" /><circle cx="8.5" cy="11" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="11" r="1" fill="currentColor" stroke="none" /><circle cx="15.5" cy="11" r="1" fill="currentColor" stroke="none" />`;
    case "stopCircle":
      return svg`<circle cx="12" cy="12" r="8.5" /><rect x="9.25" y="9.25" width="5.5" height="5.5" rx="0.8" />`;
    case "tts":
      return svg`<path d="M4 7h7m-3.5 0v10m7-7.8a4.5 4.5 0 0 1 0 5.6m2.7-8a8 8 0 0 1 0 10.4" />`;
    case "voiceOverOff":
      return svg`<circle cx="9" cy="9" r="3.25" /><path d="M3.5 19a5.8 5.8 0 0 1 11 0M16.5 7.5a4 4 0 0 1 .7 4.2M3.5 3.5l17 17" />`;
    case "wallet":
      return svg`<rect x="3.5" y="5.5" width="17" height="13.5" rx="2" /><path d="M16 10h4.5v4.5H16a2.25 2.25 0 0 1 0-4.5Z" /><circle cx="16.5" cy="12.25" r="0.8" fill="currentColor" stroke="none" />`;
    case "accountBalance":
      return svg`<polygon points="12 3 3.5 8 20.5 8" /><line x1="6.5" y1="8" x2="6.5" y2="17" /><line x1="12" y1="8" x2="12" y2="17" /><line x1="17.5" y1="8" x2="17.5" y2="17" /><line x1="3.5" y1="20" x2="20.5" y2="20" />`;
    case "addPhotoAlternate":
      return svg`<path d="M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" /><path d="M17.5 3.5v6M14.5 6.5h6" /><circle cx="9" cy="10" r="1.5" /><path d="m4 17 4.5-4.5 3 3 2.5-2.5 5 5" />`;
    case "album":
      return svg`<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="0.85" fill="currentColor" stroke="none" />`;
    case "altRoute":
      return svg`<path d="M12 20.5V14c0-2.5-5-3-5-6.5V4.5" /><path d="M12 14c0-2.5 5-3 5-6.5V4.5" /><polyline points="4.5 7 7 4.5 9.5 7" /><polyline points="14.5 7 17 4.5 19.5 7" />`;
    case "alternateEmail":
      return svg`<circle cx="12" cy="12" r="3.5" /><path d="M15.5 8.5v4.25a2.25 2.25 0 0 0 4.5 0V12a8 8 0 1 0-3.2 6.4" />`;
    case "apps":
      return svg`<rect x="4" y="4" width="3.2" height="3.2" rx="0.8" /><rect x="10.4" y="4" width="3.2" height="3.2" rx="0.8" /><rect x="16.8" y="4" width="3.2" height="3.2" rx="0.8" /><rect x="4" y="10.4" width="3.2" height="3.2" rx="0.8" /><rect x="10.4" y="10.4" width="3.2" height="3.2" rx="0.8" /><rect x="16.8" y="10.4" width="3.2" height="3.2" rx="0.8" /><rect x="4" y="16.8" width="3.2" height="3.2" rx="0.8" /><rect x="10.4" y="16.8" width="3.2" height="3.2" rx="0.8" /><rect x="16.8" y="16.8" width="3.2" height="3.2" rx="0.8" />`;
    case "autoAwesome":
      return svg`<path d="M10.5 5C10.9 8.6 13.4 11.1 17 11.5C13.4 11.9 10.9 14.4 10.5 18C10.1 14.4 7.6 11.9 4 11.5C7.6 11.1 10.1 8.6 10.5 5Z" /><path d="M18.5 3.5v4M16.5 5.5h4M18.5 16.5v3M17 18h3" />`;
    case "autoStories":
      return svg`<path d="M12 7c-1.4-1.1-3.3-1.7-5.3-1.7-1.2 0-2.3.2-3.2.6v13c.9-.4 2-.6 3.2-.6 2 0 3.9.6 5.3 1.7z" /><path d="M12 7l6-3.5v12.6L12 19.9" /><path d="M20.5 6.5v13c-.9-.4-2-.6-3.2-.6" />`;
    case "backgroundReplace":
      return svg`<path d="M4.5 14V6.5a2 2 0 0 1 2-2H14" stroke-dasharray="2.6 2.2" /><rect x="7.5" y="7.5" width="12.5" height="12.5" rx="2" /><circle cx="13.75" cy="11.75" r="2" /><path d="M9.8 17.8a4.3 4.3 0 0 1 7.9 0" />`;
    case "block":
      return svg`<circle cx="12" cy="12" r="8.5" /><line x1="6" y1="6" x2="18" y2="18" />`;
    case "calendarMonth":
      return svg`<rect x="3.5" y="5" width="17" height="15.5" rx="2" /><line x1="8" y1="3" x2="8" y2="6.5" /><line x1="16" y1="3" x2="16" y2="6.5" /><line x1="3.5" y1="9.5" x2="20.5" y2="9.5" /><circle cx="8" cy="13.25" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="13.25" r="1" fill="currentColor" stroke="none" /><circle cx="16" cy="13.25" r="1" fill="currentColor" stroke="none" /><circle cx="8" cy="16.75" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="16.75" r="1" fill="currentColor" stroke="none" /><circle cx="16" cy="16.75" r="1" fill="currentColor" stroke="none" />`;
    case "canvas":
      return svg`<rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M8 15.5 14.5 9a1.41 1.41 0 0 1 2 2L10 17.5H8z" />`;
    case "cast":
      return svg`<path d="M3.5 8V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" /><path d="M3.5 11.5a8 8 0 0 1 8 8" /><path d="M3.5 15.25a4.25 4.25 0 0 1 4.25 4.25" /><circle cx="4" cy="19" r="0.95" fill="currentColor" stroke="none" />`;
    case "celebration":
      return svg`<path d="M4 20l4.5-12 7.5 7.5z" /><path d="M14 4.5c0 1.5 1 2.5 2.5 2.5" /><path d="M19.5 9.5h1M17.5 3.5v1M20 5.5l-1 1" /><path d="M13 10l5-1.5" />`;
    case "checklist":
      return svg`<polyline points="3.5 8 5.5 10 9.25 6" /><line x1="12" y1="8.25" x2="20.5" y2="8.25" /><polyline points="3.5 16 5.5 18 9.25 14" /><line x1="12" y1="16.25" x2="20.5" y2="16.25" />`;
    case "checkroom":
      return svg`<path d="M12 7.5a2 2 0 1 0-2-2" /><path d="M12 7.5v2l8.2 5.5a1.2 1.2 0 0 1-.7 2.2H4.5a1.2 1.2 0 0 1-.7-2.2L12 9.5" />`;
    case "codeXml":
      return svg`<polyline points="7.5 8 3.5 12 7.5 16" /><polyline points="16.5 8 20.5 12 16.5 16" /><line x1="13.75" y1="6.5" x2="10.25" y2="17.5" />`;
    case "collapseAll":
      return svg`<polyline points="8 3.5 12 7.25 16 3.5" /><polyline points="8 7.5 12 11.25 16 7.5" /><polyline points="8 16.5 12 12.75 16 16.5" /><polyline points="8 20.5 12 16.75 16 20.5" />`;
    case "creditCard":
      return svg`<rect x="3" y="5.5" width="18" height="13" rx="2" /><line x1="3" y1="10" x2="21" y2="10" /><line x1="6.5" y1="14.5" x2="10.5" y2="14.5" />`;
    case "crop169":
      return svg`<rect x="3" y="6.5" width="18" height="11" rx="2" />`;
    case "crop916":
      return svg`<rect x="6.5" y="3" width="11" height="18" rx="2" />`;
    case "cropFree":
      return svg`<path d="M4 8.5V6a2 2 0 0 1 2-2h2.5" /><path d="M15.5 4H18a2 2 0 0 1 2 2v2.5" /><path d="M20 15.5V18a2 2 0 0 1-2 2h-2.5" /><path d="M8.5 20H6a2 2 0 0 1-2-2v-2.5" />`;
    case "dashboard":
      return svg`<rect x="3.5" y="3.5" width="7" height="9" rx="1.5" /><rect x="3.5" y="15.5" width="7" height="5" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="5" rx="1.5" /><rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />`;
    case "designServices":
      return svg`<path d="m4.5 19.5 1.6-4.4 10-10a2 2 0 0 1 2.8 2.8l-10 10-4.4 1.6Z" /><path d="M11.6 9.6 7.4 5.4 4.6 8.2l4.2 4.2" /><path d="m14.4 12.4 4.2 4.2-2.8 2.8-4.2-4.2" /><line x1="7.8" y1="8.6" x2="6.6" y2="9.8" /><line x1="15.4" y1="16.2" x2="14.2" y2="17.4" />`;
    case "desktopWindows":
      return svg`<rect x="3" y="4" width="18" height="12.5" rx="2" /><line x1="12" y1="16.5" x2="12" y2="20" /><line x1="8" y1="20" x2="16" y2="20" />`;
    case "directionsCar":
      return svg`<path d="M4.5 13l1.6-4.6A2 2 0 0 1 8 7h8a2 2 0 0 1 1.9 1.4L19.5 13" /><rect x="3.5" y="13" width="17" height="5" rx="1.5" /><path d="M6 18v1.5M18 18v1.5" /><circle cx="7.5" cy="15.5" r="0.9" fill="currentColor" stroke="none" /><circle cx="16.5" cy="15.5" r="0.9" fill="currentColor" stroke="none" />`;
    case "directionsRun":
      return svg`<circle cx="14.5" cy="4.5" r="1.75" /><path d="M7.5 11 10.5 8h3.5l1.5 3.5 3.5 1" /><path d="m11.5 8-1.5 6 3.5 2.5V21" /><path d="m6 18.5 4-4.5" />`;
    case "directionsTransit":
      return svg`<rect x="5" y="3.5" width="14" height="14" rx="3" /><line x1="5" y1="11.5" x2="19" y2="11.5" /><line x1="12" y1="3.5" x2="12" y2="11.5" /><circle cx="8.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" /><circle cx="15.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" /><line x1="8" y1="17.5" x2="6" y2="20.5" /><line x1="16" y1="17.5" x2="18" y2="20.5" />`;
    case "directionsWalk":
      return svg`<circle cx="13" cy="4.75" r="1.75" /><path d="M12.25 8.5 11 14l-3 6.5" /><path d="M11 14l3.5 2.5.75 4" /><path d="M7.5 13 10.25 9.5l2-.75 2 2.75 2.75 1" />`;
    case "doNotDisturbOn":
      return svg`<circle cx="12" cy="12" r="8.5" /><line x1="8" y1="12" x2="16" y2="12" />`;
    case "editPrompt":
      return svg`<path d="M4 20h4L19 9a2.12 2.12 0 0 0-3-3L5 17z" /><line x1="14.5" y1="7.5" x2="17.5" y2="10.5" />`;
    case "editRectangle":
      return svg`<path d="M14.5 6H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4.5" /><path d="M11 14.2 18.2 7a1.6 1.6 0 0 1 2.3 2.3l-7.2 7.2-3 .7.7-3Z" />`;
    case "editSquare":
      return svg`<path d="M13 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V11" /><path d="M10.5 13.5 18 6a1.75 1.75 0 0 1 2.5 2.5L13 16l-3.2.7.7-3.2Z" />`;
    case "enterprise":
      return svg`<path d="M7.5 20.5V4.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v16" /><path d="M3.5 20.5v-9a1 1 0 0 1 1-1h3" /><path d="M16.5 10.5h3a1 1 0 0 1 1 1v9" /><line x1="2.5" y1="20.5" x2="21.5" y2="20.5" /><path d="M10.75 7.5h2.5M10.75 11h2.5M10.75 14.25h2.5M10.5 20.5v-3h3v3" />`;
    case "enterpriseOff":
      return svg`<path d="M7.5 7.5V4.5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v12" /><path d="M7.5 11.2v9.3" /><path d="M3.5 20.5v-9a1 1 0 0 1 1-1h3" /><path d="M16.5 10.5h3a1 1 0 0 1 1 1v5.5" /><line x1="2.5" y1="20.5" x2="17" y2="20.5" /><path d="M10.75 7.5h2.5M10.75 14.25h1" /><line x1="3.5" y1="3.5" x2="20.5" y2="20.5" />`;
    case "expandAll":
      return svg`<polyline points="8 7.5 12 3.75 16 7.5" /><polyline points="8 11 12 7.25 16 11" /><polyline points="8 13 12 16.75 16 13" /><polyline points="8 16.5 12 20.25 16 16.5" />`;
    case "fileExport":
      return svg`<path d="M13.5 3.5h-7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V16" /><path d="m13.5 3.5 4 4V9" /><polyline points="13.5 3.5 13.5 7.5 17.5 7.5" /><line x1="12.5" y1="13" x2="20.5" y2="13" /><polyline points="17.75 10.25 20.5 13 17.75 15.75" />`;
    case "financeMode":
      return svg`<line x1="6" y1="20" x2="6" y2="15" /><line x1="12" y1="20" x2="12" y2="12.5" /><line x1="18" y1="20" x2="18" y2="10" /><polyline points="4 11 9.5 7 13.5 9.5 19.5 4.5" /><polyline points="16 4.5 19.5 4.5 19.5 8" />`;
    case "fitnessCenter":
      return svg`<line x1="6.5" y1="6.5" x2="17.5" y2="17.5" /><path d="m4.5 11.5 7-7M12.5 19.5l7-7M3.5 8.5l5-5M15.5 20.5l5-5" />`;
    case "flight":
      return svg`<path d="M21 15.5v-2l-8-5V4a1.5 1.5 0 0 0-3 0v4.5l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-6z" />`;
    case "floatLandscape2":
      return svg`<rect x="3" y="5" width="18" height="14" rx="2" /><rect x="11.5" y="11" width="6.5" height="5" rx="1" />`;
    case "function":
      return svg`<path d="M16.8 5.2a2.4 2.4 0 0 0-4.2 1.2l-1.2 11.2a2.4 2.4 0 0 1-4.2 1.2" /><line x1="8.2" y1="12" x2="15.4" y2="12" />`;
    case "genMedia":
      return svg`<path d="M13 5H5.5a2 2 0 0 0-2 2v11.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V11" /><polygon points="9.25 10 14.25 12.75 9.25 15.5" /><path d="M18.5 3c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8Z" fill="currentColor" stroke="none" />`;
    case "gif2":
      return svg`<path d="M9.2 10.2a2.6 2.6 0 0 0-2.4-1.7c-1.8 0-3 1.4-3 3.5s1.2 3.5 3 3.5c1.5 0 2.5-.9 2.6-2.4H7.2" /><line x1="12.5" y1="8.5" x2="12.5" y2="15.5" /><path d="M15.75 15.5v-7h4.5" /><line x1="15.75" y1="12" x2="19.25" y2="12" />`;
    case "grocery":
      return svg`<path d="M5 8.5h14l-1.2 10.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />`;
    case "healthAndSafety":
      return svg`<path d="M12 21.5s7.5-3.8 7.5-9.5V5.5L12 3 4.5 5.5V12c0 5.7 7.5 9.5 7.5 9.5z" /><path d="M12 9v6M9 12h6" />`;
    case "hiking":
      return svg`<circle cx="13.5" cy="4.5" r="1.75" /><path d="M10.5 8.5 9 21M10.5 8.5l3 2.5 3.5 1M11.5 14.5 15 21" /><path d="M17.5 8.5v12.5" /><rect x="6" y="8.5" width="2.8" height="5" rx="1" />`;
    case "homeStorage":
      return svg`<rect x="3.5" y="4" width="17" height="4.5" rx="1" /><path d="M5 8.5v10A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-10" /><path d="M10 12.5h4" />`;
    case "hotel":
      return svg`<line x1="3" y1="6.5" x2="3" y2="18" /><line x1="3" y1="15" x2="21" y2="15" /><path d="M10.5 15v-4.5a2 2 0 0 1 2-2h5.5a3 3 0 0 1 3 3V18" /><circle cx="6.75" cy="11.25" r="1.75" />`;
    case "imageEditAuto":
      return svg`<path d="M13 4.5H5.5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V11" /><circle cx="8" cy="9" r="1.25" /><path d="m3.5 17 4.2-4.2 2.8 2.8 2.5-2.5 6.2 6.2" /><path d="M18.5 3c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8Z" fill="currentColor" stroke="none" />`;
    case "inbox":
      return svg`<rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M3.5 13h4.75l1.5 2.5h4.5l1.5-2.5h4.75" />`;
    case "inkEraser":
      return svg`<path d="m15.2 4.3 4.5 4.5a1.8 1.8 0 0 1 0 2.5L11.5 19.5H6.8l-3.1-3.1a1.8 1.8 0 0 1 0-2.5l9-9.6a1.8 1.8 0 0 1 2.5 0z" /><line x1="8.5" y1="10.8" x2="13.8" y2="16.1" /><line x1="11.5" y1="19.5" x2="20" y2="19.5" />`;
    case "linkOff":
      return svg`<path d="M10.5 16H7.5a4 4 0 0 1-1.3-7.78" /><path d="M13.5 8h3a4 4 0 0 1 2.75 6.9" /><line x1="8.5" y1="12" x2="10.2" y2="12" /><line x1="3.5" y1="3.5" x2="20.5" y2="20.5" />`;
    case "localCafe":
      return svg`<path d="M4.5 5.5h11v7a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5z" /><path d="M15.5 6.5H18a2.5 2.5 0 0 1 0 5h-2.5" /><line x1="3.5" y1="20" x2="18.5" y2="20" />`;
    case "localFireDepartment":
      return svg`<path d="M12.2 3.2c1.8 2.8 1.5 5-.2 6.8 1-.3 2-.9 2.7-2 2.4 1.6 3.6 4 3.6 6.5a6.3 6.3 0 0 1-12.6 0c0-4 2.6-7.7 6.5-11.3Z" /><path d="M12 20.8a2.5 2.5 0 0 1-2.5-2.5c0-1.5 1-2.7 2.5-3.8 1.5 1.1 2.5 2.3 2.5 3.8a2.5 2.5 0 0 1-2.5 2.5Z" />`;
    case "localHospital":
      return svg`<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" /><path d="M12 8v8M8 12h8" />`;
    case "localShipping":
      return svg`<path d="M5.25 16.5H3.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H14v10.5H9.25" /><path d="M14 9.5h3.5l3 3v3a1 1 0 0 1-1 1h-.75" /><line x1="14" y1="16.5" x2="14.75" y2="16.5" /><circle cx="7.25" cy="16.75" r="2" /><circle cx="16.75" cy="16.75" r="2" />`;
    case "map":
      return svg`<polygon points="3.5 6 9 3.75 15 6 20.5 3.75 20.5 18 15 20.25 9 18 3.5 20.25" /><line x1="9" y1="3.75" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="20.25" />`;
    case "matchCase":
      return svg`<path d="m3.5 17 4.25-10L12 17" /><line x1="5" y1="14" x2="10.5" y2="14" /><circle cx="17" cy="14" r="2.9" /><path d="M19.9 11.1V17" />`;
    case "micAlert":
      return svg`<rect x="6.75" y="3.5" width="5.5" height="10.5" rx="2.75" /><path d="M4 11.25a5.5 5.5 0 0 0 11 0" /><line x1="9.5" y1="16.75" x2="9.5" y2="20.5" /><line x1="19.25" y1="6.5" x2="19.25" y2="12" /><circle cx="19.25" cy="15.25" r="0.95" fill="currentColor" stroke="none" />`;
    case "mobile3":
      return svg`<rect x="7" y="3" width="10" height="18" rx="2.5" /><circle cx="12" cy="6" r="0.85" fill="currentColor" stroke="none" /><line x1="10" y1="18" x2="14" y2="18" />`;
    case "mobileChat":
      return svg`<path d="M10.5 3.5H7.5a2 2 0 0 0-2 2v13.5a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2V14" /><line x1="9.5" y1="18" x2="12.5" y2="18" /><path d="M12.5 5.5a1.5 1.5 0 0 1 1.5-1.5h5a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4l-2.5 2V5.5Z" />`;
    case "mood":
      return svg`<circle cx="12" cy="12" r="9" /><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" />`;
    case "musicAudio":
      return svg`<circle cx="9" cy="17" r="2.75" /><path d="M11.75 17V5.5l5.5 1.8v3.2l-5.5-1.8" /><path d="M17.2 13a3.6 3.6 0 0 1 0 4.6" /><path d="M19.5 11.2a6.2 6.2 0 0 1 0 8.2" />`;
    case "musicNote2":
      return svg`<circle cx="7.5" cy="17.5" r="2.5" /><circle cx="16.5" cy="15.5" r="2.5" /><path d="M10 17.5V6l9-2v11.5" /><path d="M10 9.5l9-2" />`;
    case "noteStack":
      return svg`<path d="M4.5 15.5V6.5a2 2 0 0 1 2-2h9" /><path d="M9.5 8h8a2 2 0 0 1 2 2v6l-4 4h-6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" /><path d="M15.5 20v-3a1 1 0 0 1 1-1h3" />`;
    case "openInBrowser":
      return svg`<path d="M8.5 19H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-3.5" /><line x1="3" y1="8.75" x2="21" y2="8.75" /><line x1="12" y1="20.5" x2="12" y2="12.25" /><polyline points="9 15.25 12 12.25 15 15.25" />`;
    case "park":
      return svg`<polygon points="12 3.5 6 11.5 9.5 11.5 5 17.5 19 17.5 14.5 11.5 18 11.5" /><line x1="12" y1="17.5" x2="12" y2="21" />`;
    case "photoPrints":
      return svg`<rect x="7.5" y="3.5" width="13" height="13" rx="2" /><path d="M4.5 7.5v10a2 2 0 0 0 2 2h10" /><circle cx="11.5" cy="7.5" r="1.25" /><path d="m7.5 14 3.5-3.5 2.5 2.5 2-2 5 5" />`;
    case "pottedPlant":
      return svg`<path d="M7 14.5h10l-1.4 5.3a1 1 0 0 1-1 .7H9.4a1 1 0 0 1-1-.7z" /><path d="M12 14.5V9" /><path d="M12 10c0-3 2-5.5 5.5-5.5 0 3.5-2.5 5.5-5.5 5.5z" /><path d="M12 11.5C12 9 10.3 7 7 7c0 3 1.8 4.5 5 4.5z" />`;
    case "psychology":
      return svg`<path d="M9 20.5v-2.2A5.5 5.5 0 0 1 5.5 13v-1a6.5 6.5 0 0 1 12.8-1.5l1.7 3h-2v2.5a2 2 0 0 1-2 2H14v2.5" /><circle cx="11.5" cy="10.5" r="2.2" />`;
    case "ramenDining":
      return svg`<path d="M4 12.5h16a8 8 0 0 1-16 0z" /><line x1="9" y1="20.5" x2="15" y2="20.5" /><path d="M5 5.5 19.5 4M5 8.5h14.5" /><path d="M8 5.2v7.3M11 4.9v7.6" />`;
    case "repeat":
      return svg`<polyline points="16.5 4 19.5 7 16.5 10" /><path d="M4.5 11.5V10a3 3 0 0 1 3-3h12" /><polyline points="7.5 20 4.5 17 7.5 14" /><path d="M19.5 12.5V14a3 3 0 0 1-3 3h-12" />`;
    case "report":
      return svg`<polygon points="8.5 3.5 15.5 3.5 20.5 8.5 20.5 15.5 15.5 20.5 8.5 20.5 3.5 15.5 3.5 8.5" /><line x1="12" y1="8" x2="12" y2="12.75" /><circle cx="12" cy="16" r="0.9" fill="currentColor" stroke="none" />`;
    case "restaurant":
      return svg`<path d="M7 3.5v6a2.5 2.5 0 0 0 5 0v-6M9.5 3.5v17" /><path d="M17 3.5v17M17 13.5h-2.5V6.5A3 3 0 0 1 17 3.5" />`;
    case "scheduleAuto":
      return svg`<path d="M20.4 11A8.5 8.5 0 1 0 11 20.4" /><path d="M12 7.5V12l2.5 1.5" /><path d="M14.5 21l2.75-6.5L20 21" /><path d="M15.4 19h3.7" />`;
    case "screenShare":
      return svg`<rect x="3" y="4.5" width="18" height="13" rx="2" /><line x1="8" y1="20.5" x2="16" y2="20.5" /><line x1="12" y1="14.5" x2="12" y2="8" /><polyline points="9 11 12 8 15 11" />`;
    case "screensaverAuto":
      return svg`<path d="M12 18H5.5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V11" /><line x1="8" y1="21" x2="12" y2="21" /><line x1="10" y1="18" x2="10" y2="21" /><path d="M14.5 21l2.75-6.5L20 21" /><path d="M15.4 19h3.7" />`;
    case "screenshotRegion":
      return svg`<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8" /><path d="M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8" /><path d="M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16" /><path d="M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" /><line x1="10.75" y1="4" x2="13.25" y2="4" /><line x1="10.75" y1="20" x2="13.25" y2="20" /><line x1="4" y1="10.75" x2="4" y2="13.25" /><line x1="20" y1="10.75" x2="20" y2="13.25" /><path d="M12 9.5v5M9.5 12h5" />`;
    case "selectWindow2":
      return svg`<rect x="7.5" y="7.5" width="13" height="13" rx="2" /><path d="M7.5 11h13" /><path d="M4 15.5V5.5A1.5 1.5 0 0 1 5.5 4h10" />`;
    case "selfImprovement":
      return svg`<circle cx="12" cy="5" r="1.75" /><path d="M12 9v5M8.5 11.5 12 9l3.5 2.5" /><path d="M6.5 18.5c1.5-2 3.5-2.5 5.5-2.5s4 .5 5.5 2.5" /><line x1="6" y1="20" x2="18" y2="20" />`;
    case "shoeCleats":
      return svg`<path d="M3.5 16.5V9h5l2 3 6 1.5c2.2.5 4 1.6 4 3v1H3.5z" /><path d="M5.5 17.5v2M10 17.5v2M14.5 17.5v2M19 17.5v2" />`;
    case "shoppingBag":
      return svg`<path d="M5 7.5h14l-1 12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z" /><path d="M9 9.5V6.5a3 3 0 0 1 6 0v3" />`;
    case "showChart":
      return svg`<polyline points="3.5 17.5 9.25 11.25 13.25 15 20.5 6.5" />`;
    case "skillet":
      return svg`<path d="M3.5 12.5h12.5l-1.2 5a2 2 0 0 1-2 1.5H6.7a2 2 0 0 1-2-1.5z" /><path d="M16 12.5 21 10" /><path d="M5 9.5h9.5M8.5 7.5h2.5" />`;
    case "spa":
      return svg`<path d="M12 5.5C9.5 8.5 9 12 12 18.5c3-6.5 2.5-10 0-13z" /><path d="M12 18.5C7 17.5 4 14.5 3.5 10c4.5.5 7 3 8.5 8.5z" /><path d="M12 18.5c5-1 8-4 8.5-8.5-4.5.5-7 3-8.5 8.5z" />`;
    case "spoke":
      return svg`<circle cx="12" cy="12.25" r="2.25" /><circle cx="12" cy="5" r="2" /><circle cx="5.7" cy="17" r="2" /><circle cx="18.3" cy="17" r="2" /><line x1="12" y1="7" x2="12" y2="10" /><line x1="10.2" y1="13.6" x2="7.3" y2="15.8" /><line x1="13.8" y1="13.6" x2="16.7" y2="15.8" />`;
    case "sportsCricket":
      return svg`<path d="m14.8 12.2-6.8-6.8a1.4 1.4 0 0 0-2 0L4.4 7a1.4 1.4 0 0 0 0 2l6.8 6.8a1.2 1.2 0 0 0 1.7 0l1.9-1.9a1.2 1.2 0 0 0 0-1.7Z" /><line x1="13.8" y1="14.8" x2="19.2" y2="20.2" /><circle cx="17.5" cy="6.5" r="2.25" />`;
    case "sportsEsports":
      return svg`<path d="M6.5 7.5h11a3.5 3.5 0 0 1 3.4 4.3l-1.1 5a2.2 2.2 0 0 1-3.8 1l-2-2.3h-4l-2 2.3a2.2 2.2 0 0 1-3.8-1l-1.1-5A3.5 3.5 0 0 1 6.5 7.5z" /><path d="M8 10.5v3M6.5 12h3" /><circle cx="15" cy="12.5" r="0.9" fill="currentColor" stroke="none" /><circle cx="17" cy="10.8" r="0.9" fill="currentColor" stroke="none" />`;
    case "sportsSoccer":
      return svg`<circle cx="12" cy="12" r="8.5" /><polygon points="12 8.6 15.2 10.95 14 14.75 10 14.75 8.8 10.95" /><line x1="12" y1="8.6" x2="12" y2="3.5" /><line x1="15.2" y1="10.95" x2="20.1" y2="9.4" /><line x1="14" y1="14.75" x2="17" y2="18.9" /><line x1="10" y1="14.75" x2="7" y2="18.9" /><line x1="8.8" y1="10.95" x2="3.9" y2="9.4" />`;
    case "stickyNote":
      return svg`<path d="M6 4h12a2 2 0 0 1 2 2v9l-5 5H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" /><path d="M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20" />`;
    case "storefront":
      return svg`<path d="M4 9.5l1.5-5h13l1.5 5" /><path d="M4 9.5a2.67 2.67 0 0 0 5.33 0 2.67 2.67 0 0 0 5.34 0 2.67 2.67 0 0 0 5.33 0" /><path d="M5 11.5v8h14v-8" /><path d="M10 19.5v-4h4v4" />`;
    case "subtitlesOff":
      return svg`<path d="M8.5 5H18a2.5 2.5 0 0 1 2.5 2.5v9" /><path d="M3.5 7.5v9A2.5 2.5 0 0 0 6 19h10.5" /><path d="M7 12.5h2M15.5 12.5H17M7 16h5.5" /><line x1="3.5" y1="3.5" x2="20.5" y2="20.5" />`;
    case "teamDashboard":
      return svg`<rect x="3.5" y="4" width="17" height="16" rx="2" /><line x1="3.5" y1="10" x2="20.5" y2="10" /><line x1="12" y1="10" x2="12" y2="20" />`;
    case "terrain":
      return svg`<polygon points="14 6.5 7.5 18.5 20.5 18.5" /><polyline points="10.2 13.5 7.5 9.5 3.5 18.5 7.5 18.5" />`;
    case "travelExplore":
      return svg`<path d="M18 10.5a7.5 7.5 0 1 0-7.5 7.5" /><path d="M3 10.5h15" /><path d="M10.5 3c-2 2.1-3 4.6-3 7.5s1 5.4 3 7.5M10.5 3c2 2.1 3 4.6 3 7.5" /><circle cx="17.5" cy="17.5" r="2.5" /><line x1="19.3" y1="19.3" x2="21" y2="21" />`;
    case "trophy":
      return svg`<path d="M7.5 4.5h9v5.25a4.5 4.5 0 0 1-9 0V4.5Z" /><path d="M7.5 6.25H4.5v1.5a3 3 0 0 0 3 3" /><path d="M16.5 6.25h3v1.5a3 3 0 0 1-3 3" /><line x1="12" y1="14.25" x2="12" y2="19.5" /><line x1="8" y1="19.5" x2="16" y2="19.5" />`;
    case "unfoldLess":
      return svg`<polyline points="8 6 12 10 16 6" /><polyline points="8 18 12 14 16 18" />`;
    case "unfoldMore":
      return svg`<polyline points="8 9 12 5 16 9" /><polyline points="8 15 12 19 16 15" />`;
    case "voiceSelection":
      return svg`<circle cx="8.5" cy="8.5" r="3" /><path d="M3.5 19a5.2 5.2 0 0 1 10 0" /><line x1="15.5" y1="9.5" x2="15.5" y2="13.5" /><line x1="18.25" y1="7" x2="18.25" y2="16" /><line x1="21" y1="9.5" x2="21" y2="13.5" />`;
    case "wbSunny":
      return svg`<circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />`;
    case "webTraffic":
      return svg`<path d="m10.5 10.5 3.2 9.5 1.9-3.9 3.9-1.9-9-3.7Z" /><line x1="10.5" y1="4" x2="10.5" y2="6.8" /><line x1="4" y1="10.5" x2="6.8" y2="10.5" /><line x1="5.9" y1="5.9" x2="7.9" y2="7.9" /><line x1="15.1" y1="5.9" x2="13.1" y2="7.9" /><line x1="5.9" y1="15.1" x2="7.9" y2="13.1" />`;
    case "weekend":
      return svg`<path d="M6 11V7.5A1.5 1.5 0 0 1 7.5 6h9A1.5 1.5 0 0 1 18 7.5V11" /><path d="M4.5 11A1.5 1.5 0 0 0 3 12.5v4A1.5 1.5 0 0 0 4.5 18h15a1.5 1.5 0 0 0 1.5-1.5v-4A1.5 1.5 0 0 0 19.5 11a1.5 1.5 0 0 0-1.5 1.5V14H6v-1.5A1.5 1.5 0 0 0 4.5 11z" />`;
    case "widgets":
      return svg`<rect x="3.5" y="4.5" width="6.5" height="6.5" rx="1.2" /><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" /><rect x="13" y="14" width="6.5" height="6.5" rx="1.2" /><polygon points="16.25 3.55 20.45 7.75 16.25 11.95 12.05 7.75" />`;
    case "zoomIn":
      return svg`<circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16" y2="16" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />`;
    case "zoomOut":
      return svg`<circle cx="11" cy="11" r="7" /><line x1="20" y1="20" x2="16" y2="16" /><line x1="8" y1="11" x2="14" y2="11" />`;
    default:
      return svg`<circle cx="12" cy="12" r="8" />`;
  }
}

/**
 * Hand-drawn filled glyph overrides on `viewBox="0 0 24 24"` using `fill="currentColor"`
 * and `fill-rule="evenodd"` for interior cutouts so glyphs inherit foreground color cleanly
 * across every surface. Unmapped icons fall back to stroked paths.
 */
const FILLED_PATHS: Partial<Record<LustrousCoreIconName, () => SVGTemplateResult>> = {
  bolt: () => svg`<path d="M13.35 2.8 5.2 13.7h5.9l-1.1 7.5 8.8-10.9h-5.9l.45-7.5Z" fill="currentColor" stroke="none" />`,
  bookmarkSpark: () => svg`<path d="M7 3.75h7.1A4.4 4.4 0 0 0 17.25 9.9v10.3a.6.6 0 0 1-.9.52L11 17.65l-5.35 3.07a.6.6 0 0 1-.9-.52V6A2.25 2.25 0 0 1 7 3.75Z" fill="currentColor" stroke="none" /><path d="M18.5 2.8c.32 1.75 1.15 2.58 2.9 2.9-1.75.32-2.58 1.15-2.9 2.9-.32-1.75-1.15-2.58-2.9-2.9 1.75-.32 2.58-1.15 2.9-2.9Z" fill="currentColor" stroke="none" />`,
  cancel: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM12 10.7 9.4 8.1 8.1 9.4 10.7 12l-2.6 2.6 1.3 1.3 2.6-2.6 2.6 2.6 1.3-1.3L13.3 12l2.6-2.6-1.3-1.3L12 10.7Z" fill="currentColor" stroke="none" />`,
  checkBox: () => svg`<path fill-rule="evenodd" d="M6.25 3.5h11.5A2.75 2.75 0 0 1 20.5 6.25v11.5a2.75 2.75 0 0 1-2.75 2.75H6.25A2.75 2.75 0 0 1 3.5 17.75V6.25A2.75 2.75 0 0 1 6.25 3.5Zm10.85 5.9-6.3 6.3-3.5-3.5 1.3-1.3 2.2 2.2 5-5 1.3 1.3Z" fill="currentColor" stroke="none" />`,
  checkCircle: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm4.7 6.7-6.1 6.1-3.3-3.3 1.3-1.3 2 2 4.8-4.8 1.3 1.3Z" fill="currentColor" stroke="none" />`,
  error: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm-.95 4.7h1.9v6.1h-1.9V7.2Zm.95 7.45a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z" fill="currentColor" stroke="none" />`,
  favorite: () => svg`<path d="M12 20.5 4.7 13.5a5 5 0 0 1 7.05-7.08l.25.26.25-.26a5 5 0 0 1 7.05 7.08Z" fill="currentColor" stroke="none" />`,
  flag: () => svg`<path d="M5.5 3.25a.9.9 0 0 1 .9.9v.35h10.4a.75.75 0 0 1 .67 1.09L15.7 9l1.77 3.41a.75.75 0 0 1-.67 1.09H6.4v6.75a.9.9 0 0 1-1.8 0V4.15a.9.9 0 0 1 .9-.9Z" fill="currentColor" stroke="none" />`,
  folder: () => svg`<path d="M4.25 3.75h5.1l2.1 2.75h8.3A2 2 0 0 1 21.75 8.5v9.75a2 2 0 0 1-2 2h-15.5a2 2 0 0 1-2-2V5.75a2 2 0 0 1 2-2Z" fill="currentColor" stroke="none" />`,
  home: () => svg`<path d="M12 3.1 3.4 10.6a.6.6 0 0 0 .4 1.05H4.5v8.1a1.25 1.25 0 0 0 1.25 1.25h4v-5.75h4.5V21h4a1.25 1.25 0 0 0 1.25-1.25v-8.1h.7a.6.6 0 0 0 .4-1.05L12 3.1Z" fill="currentColor" stroke="none" />`,
  info: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 4.65a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Zm-.95 3.75h1.9v5.9h-1.9v-5.9Z" fill="currentColor" stroke="none" />`,
  label: () => svg`<path d="M3.25 6.8A1.8 1.8 0 0 1 5.05 5h10.1a1.8 1.8 0 0 1 1.44.72L21 12l-4.41 6.28a1.8 1.8 0 0 1-1.44.72H5.05a1.8 1.8 0 0 1-1.8-1.8V6.8Z" fill="currentColor" stroke="none" />`,
  lightbulb: () => svg`<path d="M12 2.75a6.5 6.5 0 0 0-3.9 11.7c.68.52 1.15 1.28 1.15 2.1v.2a.75.75 0 0 0 .75.75h4a.75.75 0 0 0 .75-.75v-.2c0-.82.47-1.58 1.15-2.1A6.5 6.5 0 0 0 12 2.75Z" fill="currentColor" stroke="none" /><rect x="9.25" y="18.25" width="5.5" height="1.35" rx="0.675" fill="currentColor" stroke="none" /><rect x="10.25" y="20.25" width="3.5" height="1.3" rx="0.65" fill="currentColor" stroke="none" />`,
  lock: () => svg`<path fill-rule="evenodd" d="M12 2.75A4.75 4.75 0 0 0 7.25 7.5v2.75H6.5A2.25 2.25 0 0 0 4.25 12.5v6.25A2.25 2.25 0 0 0 6.5 21h11a2.25 2.25 0 0 0 2.25-2.25V12.5a2.25 2.25 0 0 0-2.25-2.25h-.75V7.5A4.75 4.75 0 0 0 12 2.75Zm-3 4.75a3 3 0 0 1 6 0v2.75H9V7.5Zm3 6.75a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z" fill="currentColor" stroke="none" />`,
  pauseCircle: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM8.9 8.5h2.15v7H8.9v-7Zm4.05 0h2.15v7h-2.15v-7Z" fill="currentColor" stroke="none" />`,
  pin: () => svg`<path d="M8.5 3.25h7a.75.75 0 0 1 .74.88L15.1 9l3.15 3.15a.75.75 0 0 1 .22.53v1.32a.75.75 0 0 1-.75.75h-4.87v5.25a.85.85 0 0 1-1.7 0v-5.25H6.28a.75.75 0 0 1-.75-.75v-1.32c0-.2.08-.39.22-.53L8.9 9 7.76 4.13a.75.75 0 0 1 .74-.88Z" fill="currentColor" stroke="none" />`,
  playArrow: () => svg`<path d="M7.5 5.3v13.4a1.1 1.1 0 0 0 1.68.93l10.6-6.7a1.1 1.1 0 0 0 0-1.86l-10.6-6.7A1.1 1.1 0 0 0 7.5 5.3Z" fill="currentColor" stroke="none" />`,
  playCircle: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM9.75 8.15v7.7L16.1 12l-6.35-3.85Z" fill="currentColor" stroke="none" />`,
  shield: () => svg`<path d="M12 2.5 4 5.4v6.4c0 5.5 7.1 9.1 7.72 9.4a.65.65 0 0 0 .56 0C12.9 20.9 20 17.3 20 11.8V5.4L12 2.5Z" fill="currentColor" stroke="none" />`,
  star: () => svg`<polygon points="12 3.2 14.41 9.08 20.75 9.56 15.9 13.67 17.41 19.84 12 16.5 6.59 19.84 8.1 13.67 3.25 9.56 9.59 9.08" fill="currentColor" stroke="none" />`,
  stop: () => svg`<rect x="5.5" y="5.5" width="13" height="13" rx="2.25" fill="currentColor" stroke="none" />`,
  stopCircle: () => svg`<path fill-rule="evenodd" d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM9.1 8.5h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6H9.1a.6.6 0 0 1-.6-.6V9.1a.6.6 0 0 1 .6-.6Z" fill="currentColor" stroke="none" />`,
  visibility: () => svg`<path fill-rule="evenodd" d="M2.2 12C3.9 7.8 7.5 5.2 12 5.2s8.1 2.6 9.8 6.8c-1.7 4.2-5.3 6.8-9.8 6.8S3.9 16.2 2.2 12ZM12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Zm0 1.8a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z" fill="currentColor" stroke="none" />`,
  warning: () => svg`<path fill-rule="evenodd" d="M10.45 4.05 2.55 18.1a1.8 1.8 0 0 0 1.56 2.7h15.78a1.8 1.8 0 0 0 1.56-2.7l-7.9-14.05a1.78 1.78 0 0 0-3.1 0Zm.65 4.85h1.8v5.2h-1.8V8.9Zm.9 6.65a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z" fill="currentColor" stroke="none" />`,
};

/** Subset of `LustrousCoreIconName` with dedicated filled SVG artwork when `filled` is enabled. */
export const LUSTROUS_FILLED_ICON_NAMES: ReadonlySet<string> = new Set<string>(Object.keys(FILLED_PATHS));

/** Built-in core icon names for docs, Storybook pickers, and tests. */
export const LUSTROUS_ICON_NAMES: readonly LustrousCoreIconName[] = [
  "accountBalance", "activity", "add", "addImage", "addPhotoAlternate", "album", "altRoute",
  "alternateEmail", "apps", "archive", "arrowBack", "arrowCircleDown", "arrowDownward",
  "arrowDropDown", "arrowForward", "arrowForwardIos", "arrowOutward", "arrowSplit", "arrowUpward",
  "aspectRatio", "assignment", "attachMoney", "autoAwesome", "autoStories", "autorenew", "avatar",
  "backgroundReplace", "backspace", "bell", "block", "bolt", "book", "bookmark", "bookmarkSpark",
  "brush", "building", "calendar", "calendarMonth", "cancel", "canvas", "cast", "celebration",
  "chatPasteGo", "chatSpark2", "check", "checkBox", "checkBoxOutlineBlank", "checkCircle",
  "checklist", "checkroom", "checkSmall", "chevronDown", "chevronLeft", "chevronRight",
  "chevronRightAlt", "chevronUp", "clock", "close", "cloud", "cloudDone", "cloudOff", "code",
  "codeBlocks", "codeOff", "codeXml", "collapseAll", "collapseEnd", "compareArrows", "compass",
  "contacts", "contrast", "copy", "creditCard", "crop169", "crop916", "cropFree", "cropLandscape",
  "cropPortrait", "cropSquare", "darkMode", "dashboard", "database", "delete", "designServices",
  "desktopWindows", "devices", "directionsCar", "directionsRun", "directionsTransit",
  "directionsWalk", "docs", "domain", "doNotDisturbOn", "download", "draw", "edit", "editPrompt",
  "editRectangle", "editSquare", "encrypted", "enterprise", "enterpriseOff", "error", "event",
  "expandAll", "explore", "extension", "favorite", "features", "fileExport", "filter", "filterAlt",
  "filterList", "finance", "financeMode", "fitnessCenter", "flag", "flight", "floatLandscape2",
  "folder", "folderOpen", "formatBold", "formatItalic", "formatListBulleted", "formatListNumbered",
  "formatUnderlined", "forward10", "function", "genMedia", "gif2", "globe", "grid", "grocery",
  "group", "groups", "headset", "health", "healthAndSafety", "helpOutline", "hideImage", "hiking",
  "home", "homeStorage", "hotel", "hourglassEmpty", "imageEditAuto", "inbox", "info", "inkEraser",
  "keyboard", "label", "language", "lassoSelect", "layers", "lightbulb", "lightMode", "link",
  "linkOff", "localCafe", "localFireDepartment", "localHospital", "localShipping", "locationOn",
  "lock", "mail", "map", "markChatRead", "markChatUnread", "matchCase", "megaphone", "menu",
  "menuBook", "mic", "micAlert", "micOff", "mobile3", "mobileChat", "modeAuto", "mood",
  "moreHoriz", "moreVert", "musicAudio", "musicNote2", "networkNode", "newReleases", "note",
  "notes", "noteStack", "openInBrowser", "openInNew", "package", "palette", "park", "pause",
  "pauseCircle", "person", "personAlert", "phone", "photo", "photoCamera", "photoLibrary",
  "photoPrints", "picture", "pin", "place", "play", "playArrow", "playCircle", "plug",
  "pottedPlant", "progressActivity", "provisional", "psychology", "public", "ramenDining",
  "recordVoiceOver", "redo", "refresh", "remove", "repeat", "replay", "replay10", "report",
  "restaurant", "rocketLaunch", "route", "scale", "scheduleAuto", "science", "screenShare",
  "screensaverAuto", "screenshotRegion", "search", "searchActivity", "selectWindow2",
  "selfImprovement", "sell", "send", "settings", "settingsAlt", "share", "share2", "shield",
  "shoeCleats", "shoppingBag", "showChart", "shuffle", "sideNav", "skillet", "skipNext",
  "skipPrevious", "sliders", "smartphone", "sms", "spa", "spoke", "sportsCricket",
  "sportsEsports", "sportsSoccer", "star", "stickyNote", "stop", "stopCircle", "storefront",
  "subdirectoryArrowRight", "subtitles", "subtitlesOff", "sync", "target", "teamDashboard",
  "terminal", "terrain", "timeline", "travelExplore", "trendingDown", "trendingFlat",
  "trendingUp", "trophy", "tts", "undo", "unfoldLess", "unfoldMore", "unlock", "unpin", "upload",
  "users", "verifiedUser", "visibility", "visibilityOff", "voiceOverOff", "voiceSelection",
  "volumeOff", "volumeUp", "wallet", "warning", "wbSunny", "webTraffic", "weekend", "widgets",
  "wifiOff", "work", "zoomIn", "zoomOut",
];

/** Icons that point in the reading direction and mirror automatically in RTL. */
export const LUSTROUS_DIRECTIONAL_ICONS: ReadonlySet<string> = new Set<string>([
  "arrowForward",
  "arrowBack",
  "backspace",
  "chevronLeft",
  "chevronRight",
  "chevronRightAlt",
  "arrowForwardIos",
  "formatListBulleted",
  "subdirectoryArrowRight",
  "sideNav",
  "send",
  "redo",
  "undo",
]);

/**
 * Icons drawn for the inline-start edge that represent the inline-end edge:
 * mirrored horizontally in LTR and left unmirrored in RTL.
 */
export const LUSTROUS_INLINE_END_ICONS: ReadonlySet<string> = new Set<string>(["collapseEnd"]);

/** Returns whether an icon is mirrored horizontally in LTR and left unmirrored in RTL. */
export function isInlineEndIcon(name: string): boolean {
  return !customIcons.has(name) && LUSTROUS_INLINE_END_ICONS.has(name);
}

function isDirectional(name: string): boolean {
  return customIcons.has(name) ? customDirectionalIcons.has(name) : LUSTROUS_DIRECTIONAL_ICONS.has(name);
}

/**
 * Renders an inline `<svg class="lustrous-icon">` with no wrapper element.
 * Decorative (`aria-hidden="true"`) unless `label` is provided (`role="img"`).
 * When `filled` is true, icons in `LUSTROUS_FILLED_ICON_NAMES` render filled paths
 * and all others fall back cleanly to stroked paths.
 */
export function renderIcon(
  name: LustrousIconName,
  size: LustrousIconSize | number = "s",
  label?: string,
  filled = false,
): SVGTemplateResult {
  const px = typeof size === "number" ? size : iconSizes[size];
  const stroke = iconStrokes[typeof size === "number" ? nearestSize(size) : size];
  const custom = customIcons.get(name);
  const filledPaths =
    !custom && filled && Object.hasOwn(FILLED_PATHS, name) ? FILLED_PATHS[name as LustrousCoreIconName] : undefined;
  const classes = ["lustrous-icon"];
  if (typeof size === "string" && Object.hasOwn(iconSizes, size)) classes.push(`lustrous-icon-${size}`);
  if (isDirectional(name)) classes.push("lustrous-icon-directional");
  else if (isInlineEndIcon(name)) classes.push("lustrous-icon-inline-end");
  if (filledPaths) classes.push("lustrous-icon-filled");
  return svg`
    <svg
      class=${classes.join(" ")}
      width=${px}
      height=${px}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width=${stroke}
      stroke-linecap="round"
      stroke-linejoin="round"
      role=${label ? "img" : nothing}
      aria-label=${label || nothing}
      aria-hidden=${label ? nothing : "true"}
    >
      ${custom ? custom.paths : filledPaths ? filledPaths() : renderCorePaths(name)}
    </svg>
  `;
}

export type LustrousIconTone = "default" | "error" | "positive" | "warning" | "primary" | "tertiary";

/** Shared `:host([tone])` / `:host([muted])` rules for `lustrous-icon` and `lustrous-chevron-icon`. */
export const lustrousIconToneStyles = css`
  :host([muted]) {
    color: var(--lustrous-text-muted);
  }
  :host([tone="error"]) {
    color: var(--lustrous-color-error);
  }
  :host([tone="positive"]) {
    color: var(--lustrous-color-positive);
  }
  :host([tone="warning"]) {
    color: var(--lustrous-color-warning);
  }
  :host([tone="primary"]) {
    color: var(--lustrous-color-primary);
  }
  :host([tone="tertiary"]) {
    color: var(--lustrous-color-tertiary);
  }
`;

/**
 * `<lustrous-icon>` — Monochrome vector icon element. Inherits `currentColor`,
 * scales stroke weight by size, mirrors directional icons in RTL, and supports
 * custom icons registered via `registerLustrousIcons()`.
 */
@customElement("lustrous-icon")
export class LustrousIcon extends LustrousElement {
  static override styles = [
    lustrousIconStyles,
    css`
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: inherit;
        line-height: 0;
        flex-shrink: 0;
        pointer-events: none;
      }
      svg.lustrous-icon {
        vertical-align: 0;
      }
    `,
    lustrousIconToneStyles,
  ];

  @property({ reflect: true }) name: LustrousIconName = "bolt";
  @property({ reflect: true }) tone?: LustrousIconTone;
  @property({ type: Boolean, reflect: true }) muted = false;
  @property({ reflect: true }) size: LustrousIconSize = "s";
  /** Render the filled SVG override when available in `LUSTROUS_FILLED_ICON_NAMES`; unmapped icons fall back to stroked paths. */
  @property({ type: Boolean, reflect: true }) filled = false;
  @property() label = "";

  protected override render() {
    return html`${renderIcon(this.name, this.size, this.label || undefined, this.filled)}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-icon": LustrousIcon;
  }
}
