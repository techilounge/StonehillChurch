import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig keeps JSX as-is for Next; tests that import a page need it compiled.
  oxc: {
    jsx: { runtime: "automatic" },
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      // The Next.js compiler supplies this module in real builds.
      "next/root-params": fileURLToPath(new URL("./tests/stubs/root-params.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
    environment: "node",
    globals: false,
  },
});
