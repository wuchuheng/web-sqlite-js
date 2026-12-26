import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { defineAsyncComponent, h } from "vue";
import ImagePreviewer from "./components/ImagePreviewer.vue";
import "./custom.css";

const HomePage = defineAsyncComponent(
  () => import("./components/HomePage.vue"),
);

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("ImagePreviewer", ImagePreviewer);
  },
  Layout: () => {
    return h(DefaultTheme.Layout, null, {
      "home-hero-before": () => h(HomePage),
    });
  },
} satisfies Theme;
