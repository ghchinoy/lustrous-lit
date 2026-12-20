/** Core built-in Lustrous icon names (24×24 stroke grid, hermetic inline SVGs). */
export type LustrousCoreIconName =
  | "ExternalLink"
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

/** Subset of `LustrousCoreIconName` with dedicated filled SVG artwork when `filled` is enabled. */
export const LUSTROUS_FILLED_ICON_NAMES: ReadonlySet<string> = /* @__PURE__ */ new Set<string>([
  "bolt",
  "bookmarkSpark",
  "cancel",
  "checkBox",
  "checkCircle",
  "error",
  "favorite",
  "flag",
  "folder",
  "home",
  "info",
  "label",
  "lightbulb",
  "lock",
  "pauseCircle",
  "pin",
  "playArrow",
  "playCircle",
  "shield",
  "star",
  "stop",
  "stopCircle",
  "visibility",
  "warning",
]);

/** Built-in core icon names for docs, Storybook pickers, and tests. */
export const LUSTROUS_ICON_NAMES: readonly LustrousCoreIconName[] = [
  "accountBalance",
  "activity",
  "add",
  "addImage",
  "addPhotoAlternate",
  "album",
  "altRoute",
  "alternateEmail",
  "apps",
  "archive",
  "arrowBack",
  "arrowCircleDown",
  "arrowDownward",
  "arrowDropDown",
  "arrowForward",
  "arrowForwardIos",
  "arrowOutward",
  "arrowSplit",
  "arrowUpward",
  "aspectRatio",
  "assignment",
  "attachMoney",
  "autoAwesome",
  "autoStories",
  "autorenew",
  "avatar",
  "backgroundReplace",
  "backspace",
  "bell",
  "block",
  "bolt",
  "book",
  "bookmark",
  "bookmarkSpark",
  "brush",
  "building",
  "calendar",
  "calendarMonth",
  "cancel",
  "canvas",
  "cast",
  "celebration",
  "chatPasteGo",
  "chatSpark2",
  "check",
  "checkBox",
  "checkBoxOutlineBlank",
  "checkCircle",
  "checklist",
  "checkroom",
  "checkSmall",
  "chevronDown",
  "chevronLeft",
  "chevronRight",
  "chevronRightAlt",
  "chevronUp",
  "clock",
  "close",
  "cloud",
  "cloudDone",
  "cloudOff",
  "code",
  "codeBlocks",
  "codeOff",
  "codeXml",
  "collapseAll",
  "collapseEnd",
  "compareArrows",
  "compass",
  "contacts",
  "contrast",
  "copy",
  "creditCard",
  "crop169",
  "crop916",
  "cropFree",
  "cropLandscape",
  "cropPortrait",
  "cropSquare",
  "darkMode",
  "dashboard",
  "database",
  "delete",
  "designServices",
  "desktopWindows",
  "devices",
  "directionsCar",
  "directionsRun",
  "directionsTransit",
  "directionsWalk",
  "docs",
  "domain",
  "doNotDisturbOn",
  "download",
  "draw",
  "edit",
  "editPrompt",
  "editRectangle",
  "editSquare",
  "encrypted",
  "enterprise",
  "enterpriseOff",
  "error",
  "event",
  "expandAll",
  "explore",
  "extension",
  "favorite",
  "features",
  "fileExport",
  "filter",
  "filterAlt",
  "filterList",
  "finance",
  "financeMode",
  "fitnessCenter",
  "flag",
  "flight",
  "floatLandscape2",
  "folder",
  "folderOpen",
  "formatBold",
  "formatItalic",
  "formatListBulleted",
  "formatListNumbered",
  "formatUnderlined",
  "forward10",
  "function",
  "genMedia",
  "gif2",
  "globe",
  "grid",
  "grocery",
  "group",
  "groups",
  "headset",
  "health",
  "healthAndSafety",
  "helpOutline",
  "hideImage",
  "hiking",
  "home",
  "homeStorage",
  "hotel",
  "hourglassEmpty",
  "imageEditAuto",
  "inbox",
  "info",
  "inkEraser",
  "keyboard",
  "label",
  "language",
  "lassoSelect",
  "layers",
  "lightbulb",
  "lightMode",
  "link",
  "linkOff",
  "localCafe",
  "localFireDepartment",
  "localHospital",
  "localShipping",
  "locationOn",
  "lock",
  "mail",
  "map",
  "markChatRead",
  "markChatUnread",
  "matchCase",
  "megaphone",
  "menu",
  "menuBook",
  "mic",
  "micAlert",
  "micOff",
  "mobile3",
  "mobileChat",
  "modeAuto",
  "mood",
  "moreHoriz",
  "moreVert",
  "musicAudio",
  "musicNote2",
  "networkNode",
  "newReleases",
  "note",
  "notes",
  "noteStack",
  "openInBrowser",
  "openInNew",
  "package",
  "palette",
  "park",
  "pause",
  "pauseCircle",
  "person",
  "personAlert",
  "phone",
  "photo",
  "photoCamera",
  "photoLibrary",
  "photoPrints",
  "picture",
  "pin",
  "place",
  "play",
  "playArrow",
  "playCircle",
  "plug",
  "pottedPlant",
  "progressActivity",
  "provisional",
  "psychology",
  "public",
  "ramenDining",
  "recordVoiceOver",
  "redo",
  "refresh",
  "remove",
  "repeat",
  "replay",
  "replay10",
  "report",
  "restaurant",
  "rocketLaunch",
  "route",
  "scale",
  "scheduleAuto",
  "science",
  "screenShare",
  "screensaverAuto",
  "screenshotRegion",
  "search",
  "searchActivity",
  "selectWindow2",
  "selfImprovement",
  "sell",
  "send",
  "settings",
  "settingsAlt",
  "share",
  "share2",
  "shield",
  "shoeCleats",
  "shoppingBag",
  "showChart",
  "shuffle",
  "sideNav",
  "skillet",
  "skipNext",
  "skipPrevious",
  "sliders",
  "smartphone",
  "sms",
  "spa",
  "spoke",
  "sportsCricket",
  "sportsEsports",
  "sportsSoccer",
  "star",
  "stickyNote",
  "stop",
  "stopCircle",
  "storefront",
  "subdirectoryArrowRight",
  "subtitles",
  "subtitlesOff",
  "sync",
  "target",
  "teamDashboard",
  "terminal",
  "terrain",
  "timeline",
  "travelExplore",
  "trendingDown",
  "trendingFlat",
  "trendingUp",
  "trophy",
  "tts",
  "undo",
  "unfoldLess",
  "unfoldMore",
  "unlock",
  "unpin",
  "upload",
  "users",
  "verifiedUser",
  "visibility",
  "visibilityOff",
  "voiceOverOff",
  "voiceSelection",
  "volumeOff",
  "volumeUp",
  "wallet",
  "warning",
  "wbSunny",
  "webTraffic",
  "weekend",
  "widgets",
  "wifiOff",
  "work",
  "zoomIn",
  "zoomOut",
];
