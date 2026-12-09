import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Launch gate configuration. Kept separate from `vitest.config.ts` because the
 * gate is expected to fail until editorial content is approved: it must never
 * turn the normal suite red.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/launch/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
