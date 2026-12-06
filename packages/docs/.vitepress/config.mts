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
          { text: 'Install', link: '/documentation/install' },
        ],
      },
      {
        text: 'Packages',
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
