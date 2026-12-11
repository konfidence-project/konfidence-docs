import { readdirSync, readFileSync } from "node:fs";
import type { DefaultTheme } from "vitepress";

// ADR pages are numbered by id; the sidebar lists them from their
// frontmatter so adding a record never needs a config change.
const adrDir = "src/docs/extend-customize/decisions";
const adrItems = readdirSync(adrDir)
  .filter((f) => /^adr-\d{4}-.*\.md$/.test(f))
  .toSorted()
  .map((f) => {
    const src = readFileSync(`${adrDir}/${f}`, "utf8");
    const id = src.match(/^id:\s*ADR-(\d{4})/m)?.[1] ?? f.slice(4, 8);
    const title = src.match(/^title:\s*"?(.*?)"?\s*$/m)?.[1] ?? f;
    return {
      text: `${id} · ${title}`,
      link: `/docs/extend-customize/decisions/${f.replace(/\.md$/, "")}`,
    };
  });

// Community grouping carried over from the navigation draft (9beeddd).
// Keep maintained source URLs so existing links continue to work.
export const communitySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: "From the community",
    collapsed: false,
    items: [{ text: "Talks and podcasts", link: "/docs/extend-customize/talks-and-podcasts" }],
  },
  {
    text: "Contribute",
    collapsed: false,
    items: [
      { text: "Contributing", link: "/docs/extend-customize/code-of-conduct" },
      { text: "Local development", link: "/docs/extend-customize/local-development" },
      { text: "Test a deployer", link: "/docs/extend-customize/test-deployer-conformance" },
    ],
  },
  {
    text: "Write documentation",
    collapsed: true,
    items: [
      { text: "Style guide", link: "/docs/extend-customize/styleguide" },
      { text: "Guide templates", link: "/docs/extend-customize/guide-templates" },
    ],
  },
  {
    text: "Architecture",
    collapsed: true,
    items: [
      { text: "Architecture decisions", link: "/docs/extend-customize/decisions/" },
      ...adrItems,
    ],
  },
];
