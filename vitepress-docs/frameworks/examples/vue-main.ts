import { createApp } from "vue";
import { createSql } from "web-sqlite-js/vue";
import App from "./App.vue";
import { releases } from "./todos";

createApp(App).use(createSql("todos-vue", { releases })).mount("#app");
