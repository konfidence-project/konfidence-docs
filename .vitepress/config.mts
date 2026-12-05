import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vitepress";
import llmstxt from "vitepress-plugin-llms";
import { MermaidMarkdown, MermaidPlugin } from "vitepress-plugin-mermaid";

// ADR pages are numbered by id; the sidebar lists them from their
// frontmatter so adding a record never needs a config change
const adrDir = "src/docs/extend-customize/decisions";
const adrItems = readdirSync(adrDir)
  .filter((f) => /^adr-\d{4}-.*\.md$/.test(f))
  .sort()
  .map((f) => {
    const src = readFileSync(`${adrDir}/${f}`, "utf8");
    const id = src.match(/^id:\s*ADR-(\d{4})/m)?.[1] ?? f.slice(4, 8);
    const title = src.match(/^title:\s*"?(.*?)"?\s*$/m)?.[1] ?? f;
    return {
      text: `${id} · ${title}`,
      link: `/docs/extend-customize/decisions/${f.replace(/\.md$/, "")}`,
    };
  });

// pre-release mode: shows the banner and pre-alpha badge; build with
// KONFIDENCE_PRERELEASE=false to hide them
const prerelease = process.env.KONFIDENCE_PRERELEASE !== "false";

// Keep the LLM outputs in sync with the pages omitted from the public site.
const excludedPages = [
  "docs/overview.md",
  "docs/getting-started/create-vector.md",
  "docs/develop-integrate/observe-improve/paved-road.md",
  "docs/develop-integrate/run-migrations.md",
  "docs/extend-customize/create-deployer.md",
  "docs/reference/deployer-specification.md",
  "docs/reference/releases.md",
];

// Architecture decision records are internal design history, not product
// documentation. They stay on the site but are left out of the LLM outputs.
// The glob covers the whole ADR directory (records and decision log), so new
// ADRs are excluded automatically. Patterns are relative to srcDir.
const llmsExcludedPages = [`${adrDir.replace(/^src\//, "")}/**`];

// Other pages link to ADRs. The LLM outputs have no Markdown copies of the
// ADRs, so turn site-internal links to them into plain text after the build.
// Relative links (../../extend-customize/decisions/...) are matched by the
// directory name, which is unique under src/. External URLs stay untouched.
const adrSegment = adrDir.split("/").pop();
const adrLink = new RegExp(
  String.raw`\[([^\]]*)\]\((?:https://konfidence\.cloud)?(?:[^)\s:]*/)?` +
    adrSegment +
    String.raw`(?:[/#][^)\s]*)?\)`,
  "g",
);
function stripAdrLinks(outDir: string) {
  const files = readdirSync(outDir, { recursive: true, encoding: "utf8" });
  for (const file of files) {
    if (!/(^|\/)llms(-full)?\.txt$|\.md$/.test(file)) continue;
    const path = join(outDir, file);
    const src = readFileSync(path, "utf8");
    const out = src.replace(adrLink, "$1");
    if (out !== src) writeFileSync(path, out);
  }
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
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
    plugins: [
      MermaidPlugin({ securityLevel: "strict" }),
      llmstxt({
        domain: "https://konfidence.cloud",
        ignoreFiles: [...excludedPages, ...llmsExcludedPages],
      }),
    ],
    // Bundle Mermaid's CommonJS dependencies for the browser. The withMermaid
    // helper looks for them at the project root, where pnpm does not expose them.
    optimizeDeps: {
      include: ["mermaid"],
    },
    publicDir: "../public",
    ssr: {
      noExternal: ["vitepress-openapi"],
    },
    define: {
      __PRERELEASE__: JSON.stringify(prerelease),
    },
  },
  head: [
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    [
      "link",
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
    ],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
        rel: "stylesheet",
      },
    ],
  ],
  title: "Konfidence",
  description: "Public Documentation for Project Konfidence",
  // pages for features that are not part of the initial release; recoverable
  // from git history / re-enabled by removing them here (issue #814)
  srcExclude: excludedPages,
  buildEnd(siteConfig) {
    stripAdrLinks(siteConfig.outDir);
  },
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config

    logo: {
      light: "/assets/logo/full/SVG/400_konfidence_logo_light.svg",
      dark: "/assets/logo/full/SVG/400_konfidence_logo_dark.svg",
    },
    siteTitle: false,

    // Navigation bar
    nav: [{ text: "Docs", link: "/docs/getting-started/quickstart" }],

    socialLinks: [
      { icon: "github", link: "https://github.com/konfidence-project" },
    ],

    // Sidebar navigation
    sidebar: {
      "/docs/": [
        {
          text: "Getting started",
          collapsed: false,
          items: [
            {
              text: "Quickstart",
              link: "/docs/getting-started/quickstart",
            },
            {
              text: "Deliver an application",
              link: "/docs/getting-started/deliver-an-application",
            },
            {
              text: "Install the kden CLI",
              link: "/docs/getting-started/install-cli",
            },
          ],
        },
        {
          text: "Core concepts",
          collapsed: true,
          items: [
            {
              text: "Artifacts and vectors",
              link: "/docs/core-concepts/vectors-and-artifacts",
            },
            {
              text: "Landscapes and stages",
              link: "/docs/core-concepts/landscapes-and-stages",
            },
            {
              text: "Deployment model",
              link: "/docs/core-concepts/deployment-model",
            },
            {
              text: "Promotions and delivery flow",
              link: "/docs/core-concepts/delivery-flow",
            },
          ],
        },
        {
          text: "Develop & Integrate",
          collapsed: true,
          items: [
            {
              text: "Your application in Konfidence",
              link: "/docs/develop-integrate/prepare-your-application",
            },
            {
              text: "Artifacts",
              link: "/docs/develop-integrate/artifact-types/",
              items: [
                {
                  text: "Types of artifacts",
                  link: "/docs/develop-integrate/artifact-types/",
                },
                {
                  text: "Kustomize",
                  link: "/docs/develop-integrate/artifact-types/kustomize",
                },
                {
                  text: "Helm",
                  link: "/docs/develop-integrate/artifact-types/helm",
                },
                {
                  text: "Publish artifacts",
                  link: "/docs/develop-integrate/artifact-types/publish-artifacts",
                },
              ],
            },
            {
              text: "Build vectors",
              link: "/docs/develop-integrate/observe-improve/build-vectors",
            },
            {
                text: "Advanced features",
                link: "/docs/develop-integrate/advanced-features/",
                items: [
                    {
                        text: "Read feature flags in your application",
                        link: "/docs/develop-integrate/advanced-features/feature-flags",
                    },
                    {
                        text: "Expose a Service through stage ingress",
                        link: "/docs/develop-integrate/advanced-features/expose-service",
                    },
                    {
                        text: "Configure signing and verification",
                        link: "/docs/develop-integrate/advanced-features/configure-signing-and-verification",
                    },
                    {
                        text: "Vector Data / Configuration",
                        collapsed: true,
                        items: [
                            {
                                text: "Overview",
                                link: "/docs/develop-integrate/vector-data/overview",
                            },
                            {
                                text: "Add configuration to a vector",
                                link: "/docs/develop-integrate/vector-data/vector-configuration",
                            },
                            {
                                text: "Add deployment results to an artifact",
                                link: "/docs/develop-integrate/vector-data/deployment-results",
                            },
                            {
                                text: "Access vector data in your application",
                                link: "/docs/develop-integrate/vector-data/access-vector-data",
                            },
                        ],
                    },
                ],
            },
          ],
        },
        {
          text: "Deploy & Operate",
          collapsed: true,
          items: [
            {
              text: "Prepare",
              items: [
                {
                  text: "System architecture",
                  link: "/docs/deploy-operate/plan/system-architecture",
                },
                {
                  text: "Plan for high availability",
                  link: "/docs/deploy-operate/plan/high-availability",
                },
                {
                  text: "Gateway routing",
                  link: "/docs/deploy-operate/plan/gateway-routing",
                },
              ],
            },
            {
              text: "Install the platform",
              items: [
                {
                  text: "Install Konfidence",
                  link: "/docs/deploy-operate/install/konfidence-installation",
                },
                {
                  text: "Give teams access to the dashboard and API",
                  link: "/docs/deploy-operate/install/expose-api",
                },
                {
                  text: "Choose and install deployers",
                  collapsed: true,
                  items: [
                    {
                      text: "Choose a deployer",
                      link: "/docs/deploy-operate/install/deployer/overview",
                    },
                    {
                      text: "Install the Kubernetes deployer",
                      link: "/docs/deploy-operate/install/deployer/kubernetes",
                    },
                    {
                      text: "Supported Gateways",
                      collapsed: true,
                      items: [
                        {
                          text: "Envoy Gateway",
                          link: "/docs/deploy-operate/install/deployer/kubernetes/envoy-gateway",
                        },
                        {
                          text: "Istio",
                          link: "/docs/deploy-operate/install/deployer/kubernetes/istio",
                        },
                        {
                          text: "Traefik",
                          link: "/docs/deploy-operate/install/deployer/kubernetes/traefik",
                        },
                      ],
                    },
                  ],
                },
                {
                  text: "Connect artifact registries",
                  link: "/docs/deploy-operate/install/connect-registries",
                },
              ],
            },
            {
              text: "Administer projects and access",
              items: [
                {
                  text: "Create a project",
                  link: "/docs/deploy-operate/control-access/projects",
                },
                {
                  text: "Grant teams access to a project",
                  link: "/docs/deploy-operate/control-access/access-control",
                },
                {
                  text: "Grant CI pipelines access",
                  link: "/docs/deploy-operate/control-access/grant-ci-access",
                },
              ],
            },
            {
              text: "Prepare delivery environments",
              items: [
                {
                  text: "Create a landscape",
                  link: "/docs/deploy-operate/manage-delivery/landscapes",
                },
                {
                  text: "Configure deployment targets for a landscape",
                  link: "/docs/deploy-operate/manage-delivery/deployment-targets",
                },
                {
                  text: "Configure landscape services",
                  collapsed: true,
                  items: [
                    {
                      text: "Choose landscape services",
                      link: "/docs/deploy-operate/install/runtime-components/overview",
                    },
                    {
                      text: "Install the Vector Data Service",
                      link: "/docs/deploy-operate/install/runtime-components/vector-data-service",
                    },
                  ],
                },
              ],
            },
            {
              text: "Run delivery",
              items: [
                {
                  text: "Create a stage",
                  link: "/docs/deploy-operate/manage-delivery/stages",
                },
                {
                  text: "Set up and run promotion flows",
                  link: "/docs/deploy-operate/manage-delivery/promote-vectors",
                },
              ],
            },
          ],
        },
        {
          text: "Extend & Customize",
          collapsed: true,
          items: [
            {
              text: "Contributing",
              link: "/docs/extend-customize/code-of-conduct",
            },
            {
              text: "Local development",
              link: "/docs/extend-customize/local-development",
            },
            { text: "Style guide", link: "/docs/extend-customize/styleguide" },
            {
              text: "Guide templates",
              link: "/docs/extend-customize/guide-templates",
            },
            {
              text: "Architecture decisions",
              link: "/docs/extend-customize/decisions/",
              collapsed: true,
              items: adrItems,
            },
          ],
        },
        {
          text: "Reference",
          collapsed: true,
          items: [
            { text: "Glossary", link: "/docs/reference/glossary" },
            { text: "CRDs", link: "/docs/reference/crd" },
            { text: "CLI", link: "/docs/reference/cli" },
            { text: "API", link: "/docs/reference/api" },
            {
              text: "Deployer specification",
              link: "https://github.com/konfidence-project/konfidence/blob/main/conformance/specs/deployer.md",
            },
            { text: "Helm values: konfidence", link: "/docs/reference/helm-values-konfidence" },
            { text: "Helm values: orchestrator", link: "/docs/reference/helm-values-orchestrator" },
          ],
        },
      ],
    },

    // Edit link configuration
    editLink: {
      pattern:
        "https://github.com/konfidence-project/konfidence-docs/edit/main/src/:path",
      text: "Edit this page on GitHub",
    },

    // search configuration
    search: {
      provider: "local",
    },
  },
});
