import { defineConfig } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import convexPlugin from "@convex-dev/eslint-plugin";

export default defineConfig([
  {
    ignores: [
      "apps/api/convex/_generated/**",
      "**/.next/**",
      "acceptance-results/**",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  { settings: { next: { rootDir: "apps/web" } } },
  // The Convex functions live in src/contexts, convex/ only re-exports them.
  ...convexPlugin.configs.recommended.map((config) => ({
    ...config,
    files: ["apps/api/**/*.ts"],
  })),
  {
    files: ["apps/api/**/*.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
]);
