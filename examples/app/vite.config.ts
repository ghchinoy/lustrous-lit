import { fileURLToPath } from "node:url";
import { defineConfig, type HtmlTagDescriptor, type Plugin } from "vite";
import { minifyLitTemplates } from "../../scripts/minify-lit-templates.mjs";

const repoPath = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));

/** Production-only Vite plugin minifying Lit `css`/`html`/`svg` tagged templates in aliased `src/` and app pages. */
function minifyLitTemplatesPlugin(): Plugin {
  return {
    name: "meridian-minify-lit-templates",
    apply: "build",
    transform(code, id) {
      const cleanId = id.split("?")[0] ?? id;
      if (!/\.[cm]?[jt]s$/.test(cleanId) || cleanId.includes("node_modules")) return null;
      if (!code.includes("lit")) return null;
      const result = minifyLitTemplates(code, cleanId);
      if (!result.stats.changed) return null;
      return { code: result.code, map: result.map };
    },
  };
}

/**
 * Injects `<link rel="preload" as="font" type="font/woff2" crossorigin>` tags for the
 * primary Latin webfont subsets emitted by Vite so cold loads start font fetches in parallel
 * with scripts instead of waiting behind JS execution.
 */
function preloadPrimaryLatinFontsPlugin(): Plugin {
  let resolvedBase = "/";
  return {
    name: "meridian-preload-primary-latin-fonts",
    configResolved(config) {
      resolvedBase = config.base.endsWith("/") ? config.base : `${config.base}/`;
    },
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const tags: HtmlTagDescriptor[] = [];
        for (const fileName of Object.keys(ctx.bundle)) {
          if (
            fileName.endsWith(".woff2") &&
            (fileName.includes("GoogleSansFlex-latin-") || fileName.includes("GoogleSansCode-latin-")) &&
            !fileName.includes("latin-ext") &&
            !fileName.includes("Italic")
          ) {
            tags.push({
              tag: "link",
              attrs: {
                rel: "preload",
                as: "font",
                type: "font/woff2",
                href: `${resolvedBase}${fileName}`,
                crossorigin: "",
              },
              injectTo: "head",
            });
          }
        }
        return tags.length > 0 ? { html, tags } : html;
      },
    },
  };
}

const COMPONENTS = [
  "lustrous-action-bar",
  "lustrous-background-glow",
  "lustrous-badge",
  "lustrous-badge-indicator",
  "lustrous-banner",
  "lustrous-bottom-sheet",
  "lustrous-box",
  "lustrous-button",
  "lustrous-checkbox",
  "lustrous-chevron-icon",
  "lustrous-code-block",
  "lustrous-collapsible-card",
  "lustrous-collapsible-container",
  "lustrous-dialog",
  "lustrous-elicitation",
  "lustrous-flex",
  "lustrous-grid",
  "lustrous-icon",
  "lustrous-icon-button",
  "lustrous-image",
  "lustrous-kbd",
  "lustrous-keyboard-shortcuts-modal",
  "lustrous-link",
  "lustrous-list",
  "lustrous-live-region",
  "lustrous-menu",
  "lustrous-modal",
  "lustrous-photo-lightbox",
  "lustrous-popover",
  "lustrous-pressable",
  "lustrous-progress-bar",
  "lustrous-prose-text",
  "lustrous-radio-group",
  "lustrous-scrollable-box",
  "lustrous-search-bar",
  "lustrous-segmented-control",
  "lustrous-segmented-list",
  "lustrous-select",
  "lustrous-side-panel",
  "lustrous-sidebar",
  "lustrous-skeleton",
  "lustrous-snackbar",
  "lustrous-spinner",
  "lustrous-split-button",
  "lustrous-switch",
  "lustrous-tabs",
  "lustrous-text",
  "lustrous-text-area",
  "lustrous-text-input",
  "lustrous-timeline",
  "lustrous-togglable-button",
  "lustrous-togglable-icon-button",
  "lustrous-tooltip",
  "lustrous-video-lightbox",
] as const;

export default defineConfig({
  plugins: [minifyLitTemplatesPlugin(), preloadPrimaryLatinFontsPlugin()],
  resolve: {
    alias: [
      {
        find: /^@ghchinoy\/lustrous-lit\/fonts\.css$/,
        replacement: repoPath("../../fonts/lustrous-fonts.css"),
      },
      {
        find: /^@ghchinoy\/lustrous-lit\/theme\.css$/,
        replacement: repoPath("../../dist/lustrous-theme.css"),
      },
      {
        find: /^@ghchinoy\/lustrous-lit\/theme$/,
        replacement: repoPath("../../src/theme/index.ts"),
      },
      {
        find: /^@ghchinoy\/lustrous-lit\/icons$/,
        replacement: repoPath("../../src/icons/index.ts"),
      },
      {
        find: /^@ghchinoy\/lustrous-lit\/icons\/runtime$/,
        replacement: repoPath("../../src/icons/runtime.ts"),
      },
      {
        find: /^@ghchinoy\/lustrous-lit\/icons\/all$/,
        replacement: repoPath("../../src/icons/all.ts"),
      },
      {
        find: /^@ghchinoy\/lustrous-lit\/icons\/(.+)$/,
        replacement: repoPath("../../src/icons/$1.ts"),
      },
      ...COMPONENTS.map((name) => ({
        find: new RegExp(`^@ghchinoy/lustrous-lit/components/${name}$`),
        replacement: repoPath(`../../src/components/${name}/${name}.ts`),
      })),
      {
        find: /^@ghchinoy\/lustrous-lit$/,
        replacement: repoPath("../../src/index.ts"),
      },
    ],
  },
  server: {
    allowedHosts: ["localhost", "127.0.0.1", "::1"],
    fs: {
      allow: [repoPath("../..")],
    },
  },
});
