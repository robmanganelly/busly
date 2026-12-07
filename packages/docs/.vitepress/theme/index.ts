import { h } from 'vue';
import DefaultTheme from 'vitepress/theme';
import '@fontsource/caveat/700.css';
import HeroCode from './HeroCode.vue';
import BuslyDiagram from './BuslyDiagram.vue';
import HomeTabs from './HomeTabs.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'home-hero-image': () => h(HeroCode),
    }),
  enhanceApp({ app }) {
    app.component('BuslyDiagram', BuslyDiagram);
    app.component('HomeTabs', HomeTabs);
  },
};
