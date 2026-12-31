import LiveExample from "./components/LiveExample.vue";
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
    app.component("LiveExample", LiveExample);
  },
  Layout: () => {
    return h(
      DefaultTheme.Layout,
      {
        // VitePress only closes the mobile sidebar on changes to the page path.
        onClickCapture(event: MouseEvent) {
          if (
            event.target instanceof Element &&
            event.target.closest('.VPSidebar.open a[href*="#"]')
          ) {
            document
              .querySelector<HTMLElement>(".Layout > .VPBackdrop.backdrop")
              ?.click();
          }
        },
      },
      {
        "home-hero-before": () => h(HomePage),
      },
    );
  },
} satisfies Theme;
