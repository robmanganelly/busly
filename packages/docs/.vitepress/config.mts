import { defineConfig } from "vitepress";
import llmstxt from "vitepress-plugin-llms";

const llmsDescription =
  "Lightweight, framework-agnostic, type-safe event bus for micro-frontends and multi-tab coordination on the same origin, built on BroadcastChannel. Adapters for JavaScript, React and Angular; store integrations for Zustand and NgRx SignalStore.";

const llmsDetails = `Busly carries typed events between parts of a frontend that otherwise can't talk to each other: micro-frontends written in different frameworks on one page, and separate tabs, windows or workers on the same origin. Transport is the browser's BroadcastChannel.

Mental model: define events once with \`eventGroup\` and \`type<T>()\` from \`@busly/events\`, as a contract shared by sender and receiver, then emit and listen through a framework adapter.

Constraints:
- Same-origin browsing contexts only; browser only (adapters are no-ops during server-side rendering).
- Payloads are not validated by the bus: event types are compile-time contracts only. Validate in your own handlers if needed.
- Events are untrusted data; don't send secrets over the bus.
- It is a messaging channel, not a shared state solution.

Agent skill with Busly patterns for coding agents: \`npx skills add obsidiancodes/skills --skill busly\`.`;

export default defineConfig({
  title: "Busly",
  description: "Framework-agnostic event bus for microfrontends and multi-tab coordination.",
  cleanUrls: true,
  lastUpdated: false,
  sitemap: { hostname: "https://busly.obsidiancodes.com" },
  srcExclude: ["snippets/**"],
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/logo.svg" }],
    ["link", { rel: "alternate", type: "text/plain", href: "/llms.txt", title: "llms.txt" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Busly" }],
    ["meta", { property: "og:title", content: "Busly: an event bus for real-world micro-frontends" }],
    [
      "meta",
      {
        property: "og:description",
        content: "Framework-agnostic, type-safe event bus for micro-frontends, tabs and workers on the same origin.",
      },
    ],
    ["meta", { property: "og:image", content: "https://busly.obsidiancodes.com/media/busly-overview-wide-poster.jpg" }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
  ],
  vite: {
    plugins: [
      llmstxt({
        domain: "https://busly.obsidiancodes.com",
        ignoreFiles: ["snippets/**"],
        customTemplateVariables: {
          description: llmsDescription,
          details: llmsDetails,
        },
      }),
    ],
  },
  themeConfig: {
    logo: "/logo.svg",
    nav: [
      { text: "Guide", link: "/documentation/introduction" },
      { text: "Packages", link: "/packages/core" },
    ],
    sidebar: [
      {
        text: "Documentation",
        items: [
          { text: "Introduction", link: "/documentation/introduction" },
          {
            text: "Usage",
            link: "/documentation/usage",
            collapsed: false,
            items: [
              { text: "TypeScript", link: "/documentation/usage/typescript" },
              { text: "Angular", link: "/documentation/usage/angular" },
              { text: "React", link: "/documentation/usage/react" },
              { text: "Web Components", link: "/documentation/usage/web-components" },
              { text: "Custom adapters", link: "/documentation/usage/adapters" },
            ],
          },
          { text: "Scope", link: "/documentation/scope-and-limitations" },
          { text: "Working with AI", link: "/documentation/working-with-ai" },
        ],
      },
      {
        text: "API Reference",
        items: [
          { text: "@busly/core", link: "/packages/core" },
          { text: "@busly/events", link: "/packages/events" },
          { text: "@busly/js", link: "/packages/js" },
          { text: "@busly/react", link: "/packages/react" },
          { text: "@busly/zustand", link: "/packages/zustand" },
          { text: "@busly/angular", link: "/packages/angular" },
          { text: "@busly/ngrx", link: "/packages/ngrx" },
        ],
      },
    ],
    socialLinks: [{ icon: "github", link: "https://github.com/robmanganelly/busly" }],
    search: { provider: "local" },
    outline: [2, 3],
  },
});
