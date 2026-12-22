import { defineConfig } from "vitest/config";

/** Needs the stack of n8n/docker-compose.yml, see .github/workflows/ci.yml. */
export default defineConfig({
  test: {
    include: ["n8n/*.itest.ts"],
    testTimeout: 60_000,
    reporters: ["default", "json"],
    outputFile: { json: "acceptance-results/n8n.json" },
  },
});
