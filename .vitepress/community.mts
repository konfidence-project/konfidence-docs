import type { DefaultTheme } from "vitepress";

// Community grouping carried over from the navigation draft (9beeddd).
// Keep maintained source URLs so existing links continue to work.
export const communitySidebar: DefaultTheme.SidebarItem[] = [
  {
    text: "From the community",
    collapsed: false,
    items: [
      { text: "Talks and podcasts", link: "/docs/extend-customize/talks-and-podcasts" },
    ],
  },
  {
    text: "Contribute",
    collapsed: false,
    items: [
      { text: "Contributing", link: "/docs/extend-customize/code-of-conduct" },
      { text: "Local development", link: "/docs/extend-customize/local-development" },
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
    ],
  },
];
