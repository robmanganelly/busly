import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'Busly',
  description: 'Framework-agnostic event bus for microfrontends and multi-tab coordination.',
  cleanUrls: true,
  lastUpdated: false,
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/documentation/introduction' },
      { text: 'Packages', link: '/packages/core' },
    ],
    sidebar: [
      {
        text: 'Documentation',
        items: [
          { text: 'Introduction', link: '/documentation/introduction' },
          {
            text: 'Usage',
            link: '/documentation/usage',
            collapsed: false,
            items: [
              { text: 'TypeScript', link: '/documentation/usage/typescript' },
              { text: 'Angular', link: '/documentation/usage/angular' },
              { text: 'React', link: '/documentation/usage/react' },
              { text: 'Web Components', link: '/documentation/usage/web-components' },
              { text: 'Custom adapters', link: '/documentation/usage/adapters' },
            ],
          },
          { text: 'Scope', link: '/documentation/scope-and-limitations' },
        ],
      },
      {
        text: 'API Reference',
        items: [
          { text: '@busly/core', link: '/packages/core' },
          { text: '@busly/events', link: '/packages/events' },
          { text: '@busly/js', link: '/packages/js' },
          { text: '@busly/react', link: '/packages/react' },
          { text: '@busly/zustand', link: '/packages/zustand' },
          { text: '@busly/angular', link: '/packages/angular' },
          { text: '@busly/ngrx', link: '/packages/ngrx' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/robmanganelly/busly' }],
    search: { provider: 'local' },
    outline: [2, 3],
  },
});
