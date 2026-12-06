import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'Wire',
  description: 'Framework-agnostic event bus for microfrontends and multi-tab coordination.',
  cleanUrls: true,
  lastUpdated: false,
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Packages', link: '/packages/core' },
    ],
    sidebar: [
      {
        text: 'Introduction',
        items: [{ text: 'Getting started', link: '/guide/getting-started' }],
      },
      {
        text: 'Packages',
        items: [
          { text: '@wire/core', link: '/packages/core' },
          { text: '@wire/events', link: '/packages/events' },
          { text: '@wire/js', link: '/packages/js' },
          { text: '@wire/react', link: '/packages/react' },
          { text: '@wire/zustand', link: '/packages/zustand' },
          { text: '@wire/angular', link: '/packages/angular' },
          { text: '@wire/ngrx', link: '/packages/ngrx' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/robmanganelly/wire' }],
    search: { provider: 'local' },
    outline: [2, 3],
  },
});
