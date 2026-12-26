import { createMutex } from "@/utils/mutex/mutex";

// Keep pending closes ahead of new opens when Vite reloads HomePage.vue.
export const runDatabaseWork = createMutex();
