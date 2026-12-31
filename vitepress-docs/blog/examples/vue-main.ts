import { createApp } from "vue";
import { createSql } from "web-sqlite-js/vue";
import App from "./App.vue";
import { database, releases } from "./store";

createApp(App).use(createSql(database, { releases })).mount("#app");
