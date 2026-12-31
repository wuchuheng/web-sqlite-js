import { playwright } from "@vitest/browser-playwright";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";
import { downloadSnapshot } from "./tests/e2e/download-command";

const rootDir = fileURLToPath(new URL(".", import.meta.url));
const srcDir = resolve(rootDir, "src");
const headless = process.env.HEADERS === "true";

/**
 * Unified E2E Test Configuration for SQLite3 WASM
 *
 * This configuration supports:
 * - OPFS E2E tests in src/jswasm/vfs/opfs/
 * - Browser E2E tests in tests/browser/
 * - Required headers for OPFS and SharedArrayBuffer functionality
 */
export default defineConfig({
  test: {
    // Release checks keep complete copies of earlier test suites under tmp/.
    exclude: [...configDefaults.exclude, "tmp/**"],
    // Include both OPFS and browser E2E tests
    include: [
      // "src/jswasm/vfs/opfs/*.e2e-test.ts",
      "**/*.e2e.test.ts",
      // "src/**/*.test.ts",
    ],

    // Setup file for E2E tests
    setupFiles: ["./vitest.e2e.setup.ts"],

    // Concurrent OPFS writes can push the 32 MiB archive seed past the worker deadline.
    // maxWorkers: 2,

    // Browser testing configuration
    browser: {
      commands: { downloadSnapshot },
      enabled: true,
      instances: [
        {
          browser: "chromium",
        },
      ],
      provider: playwright(),
      headless,
    },

    // Test timeout for E2E tests
    testTimeout: 1000 * 60 * 3,

    // Reporters
    reporters: ["default"],
  },

  // Server configuration for OPFS/SAB support
  server: {
    headers: {
      // Required for SharedArrayBuffer and OPFS functionality
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  },

  // Build configuration for test dependencies
  build: {
    target: "esnext",
    minify: false,
  },

  resolve: {
    alias: {
      "@": srcDir,
      "web-sqlite-js": resolve(srcDir, "main.ts"),
    },
  },

  /* Optimize dependencies */
  optimizeDeps: {
    exclude: ["web-sqlite-js"],
  },

  // Worker configuration for OPFS proxy tests
  worker: {
    format: "es",
  },
});
