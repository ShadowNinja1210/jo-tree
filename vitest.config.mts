import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    setupFiles: ["./test/setup.ts"],
    fileParallelism: false, // test files share one database
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
