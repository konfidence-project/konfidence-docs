import { readdirSync, readFileSync } from "node:fs";
import { sep } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfigWithTheme, type DefaultTheme } from "vitepress";
import { MermaidMarkdown, MermaidPlugin } from "vitepress-plugin-mermaid";
import { communitySidebar } from "./community.mts";

// released versions, newest first; written by `pnpm docs:version`.
// src/docs is the development version, src/<version>/docs the snapshots
const versions: { version: string; konfidence: string; klo: string }[] = JSON.parse(
  readFileSync("versions.json", "utf8"),
);
const docsBase = versions.length ? `/${versions[0].version}/docs` : "/docs";
const quickstart = (base: string) => `${base}/getting-started/quickstart`;

// pages for features that are not part of the initial release; recoverable
// from git history / re-enabled by removing them here (issue #814)
const srcExclude = [
  "docs/overview.md",
  "docs/getting-started/create-vector.md",
  "docs/develop-integrate/observe-improve/paved-road.md",
  "docs/develop-integrate/run-migrations.md",
  "docs/extend-customize/create-deployer.md",
  "docs/reference/deployer-specification.md",
  "docs/reference/releases.md",
];

// the pages of every version, keyed "" for development, so the version menu
// can open the same page in another version. Snapshots never contain the
// excluded pages or the unversioned ADRs
const listPages = (dir: string) =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((file) => file.split(sep).join("/"))
    .filter((page) => page.endsWith(".md") && !page.startsWith("extend-customize/decisions/"));
const versionPages: Record<string, string[]> = {
  "": listPages("src/docs").filter((page) => !srcExclude.includes(`docs/${page}`)),
};
for (const { version } of versions) versionPages[version] = listPages(`src/${version}/docs`);

// every version carries its own sidebar.json so old versions keep their
// structure. ADRs stay unversioned, so their links keep pointing at /docs/
const versionLinks = (
  items: DefaultTheme.SidebarItem[],
  version: string,
): DefaultTheme.SidebarItem[] =>
  items.map(({ link, items: children, ...item }) => ({
    ...item,
    ...(link && {
      link: /^\/docs\/extend-customize\/decisions(\/|$)/.test(link)
        ? link
        : link.replace(/^\/docs\//, `/${version}/docs/`),
    }),
    ...(children && { items: versionLinks(children, version) }),
  }));

const readSidebar = (path: string): DefaultTheme.SidebarItem[] =>
  JSON.parse(readFileSync(path, "utf8"));
const sidebar: DefaultTheme.SidebarMulti = {
  "/docs/extend-customize/": communitySidebar,
  "/docs/": readSidebar("src/docs/sidebar.json"),
};
for (const { version } of versions) {
  sidebar[`/${version}/docs/`] = versionLinks(
    readSidebar(`src/${version}/docs/sidebar.json`),
    version,
  );
}

// pre-release mode: shows the pre-release banner; build with
// KONFIDENCE_PRERELEASE=false to hide them
const prerelease = process.env.KONFIDENCE_PRERELEASE !== "false";

// https://vitepress.dev/reference/site-config
// the custom theme keys the version components read
type ThemeConfig = DefaultTheme.Config & {
  versions: typeof versions;
  versionPages: typeof versionPages;
};

export default defineConfigWithTheme<ThemeConfig>({
  srcDir: "./src",
  markdown: {
    config(md) {
      md.use(MermaidMarkdown);
    },
  },
  // The quickstart links to the port-forwarded dashboard; localhost URLs are
  // reachable only while the reader runs the guide, so skip them in the check.
  ignoreDeadLinks: [/^https?:\/\/localhost(:\d+)?/],
  vite: {
    plugins: [MermaidPlugin({ securityLevel: "strict" })],
    // Bundle Mermaid's CommonJS dependencies for the browser. The withMermaid
    // helper looks for them at the project root, where pnpm does not expose them.
    optimizeDeps: {
      include: ["mermaid"],
    },
    publicDir: "../public",
    ssr: {
      noExternal: ["vitepress-openapi"],
    },
    resolve: {
      // the nav bar title also holds the version switcher, see NavBarTitle.vue
      alias: [
        {
          find: /^.*\/VPNavBarTitle\.vue$/,
          replacement: fileURLToPath(
            new URL("./theme/components/NavBarTitle.vue", import.meta.url),
          ),
        },
      ],
    },
    define: {
      __PRERELEASE__: JSON.stringify(prerelease),
    },
  },
  head: [
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
        rel: "stylesheet",
      },
    ],
    // Go resolves every module path under konfidence.cloud through this tag.
    // It must sit on every page, 404.html included: Pages ignores ?go-get=1,
    // and the go command reads the tag from any status code.
    [
      "meta",
      {
        name: "go-import",
        content: "konfidence.cloud git https://github.com/konfidence-project/konfidence",
      },
    ],
  ],
  title: "Konfidence",
  description: "Public Documentation for Project Konfidence",
  srcExclude,
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config

    logo: {
      light: "/assets/logo/full/SVG/400_konfidence_logo_light.svg",
      dark: "/assets/logo/full/SVG/400_konfidence_logo_dark.svg",
    },
    siteTitle: false,

    // Navigation bar
    nav: [
      {
        text: "Docs",
        link: quickstart(docsBase),
        activeMatch: "^/(\\d+\\.\\d+/)?docs/(?!extend-customize(?:/|$))",
      },
      {
        text: "Community",
        link: "/docs/extend-customize/code-of-conduct",
        activeMatch: "^/docs/extend-customize/",
      },
    ],

    // the version banner and menu read these from the theme
    versions,
    versionPages,

    socialLinks: [{ icon: "github", link: "https://github.com/konfidence-project" }],

    // Sidebar navigation: one tree per version
    sidebar,

    // Edit link configuration
    editLink: {
      pattern: "https://github.com/konfidence-project/konfidence-docs/edit/main/src/:path",
      text: "Edit this page on GitHub",
    },

    // search configuration
    search: {
      provider: "local",
      options: {
        miniSearch: {
          searchOptions: {
            // every version is indexed; keep hits within the reader's own one.
            // serialized into the client, so it must not use config variables
            filter: (result: { id: string }) => {
              // oxlint-disable-next-line unicorn/consistent-function-scoping -- must stay inside the serialized function
              const prefix = (path: string) => path.match(/^\/(\d+\.\d+)\//)?.[1] ?? "";
              return prefix(result.id) === prefix(window.location.pathname);
            },
          },
        },
      },
    },
  },
});
