import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The codebase has no `any` (QA-004, 2026-12-19). Use `unknown` and
      // narrow, or a real type; see types/pageBuilder.ts for block content.
      "@typescript-eslint/no-explicit-any": "error",
      // Purely stylistic: React escapes text content, so apostrophes and
      // quotes in JSX text are safe.
      "react/no-unescaped-entities": "off",
    },
  },
  {
    // New React Compiler rules in eslint-config-next 16 (react-hooks v7).
    // Warnings until the 16 existing findings are fixed (BACKLOG QA-008).
    // Same file pattern as eslint-config-next, which registers the plugin.
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
    },
  },
  {
    // Plain Node scripts are CommonJS by design.
    files: ["scripts/**/*.js", "scripts/**/*.cjs"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-stale-*/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
