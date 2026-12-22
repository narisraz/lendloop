import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, test } from "vitest";

const root = join(process.cwd(), "convex");

/** What each layer may import, besides itself. Everything else is refused. */
const ALLOWED: Record<string, string[]> = {
  domain: [],
  application: ["domain"],
};

function importsOf(file: string): string[] {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map(
    (match) => match[1],
  );
}

describe("layers", () => {
  for (const [layer, allowed] of Object.entries(ALLOWED)) {
    const files = readdirSync(join(root, layer)).filter(
      (name) => name.endsWith(".ts") && !name.endsWith(".test.ts"),
    );
    test(`${layer} has files to check`, () => {
      expect(files.length).toBeGreaterThan(0);
    });
    test.each(files)(`${layer}/%s only depends on inner layers`, (name) => {
      const file = join(root, layer, name);
      const outside = importsOf(file).filter((path) => {
        if (!path.startsWith(".")) return true;
        const target = relative(root, resolve(join(root, layer), path));
        return ![layer, ...allowed].includes(target.split("/")[0]);
      });
      expect(outside).toEqual([]);
    });
  }
});
