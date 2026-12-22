import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, test } from "vitest";

// The dependency rules, checked against the real code on every test run.

const SRC = join(process.cwd(), "src");
const CONTEXTS = ["members", "catalog", "lending", "notifications"];

/** The layers of its own context each layer may import, besides itself. */
const ALLOWED: Record<string, string[]> = {
  domain: [],
  application: ["domain"],
  infrastructure: ["domain", "application"],
  presentation: ["domain", "application", "infrastructure"],
};

interface Import {
  from: string;
  /** Relative to src, or the package name. */
  to: string;
  local: boolean;
}

function importsOf(path: string): Import[] {
  const source = readFileSync(join(SRC, path), "utf8");
  const targets = source.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g);
  return [...targets].map(([, target]) => {
    const local = target.startsWith(".");
    const to = local
      ? relative(SRC, resolve(SRC, dirname(path), target))
      : target;
    return { from: path, to, local };
  });
}

const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter(
  (path) => path.endsWith(".ts") && !path.endsWith(".spec.ts"),
);
const imports = files.flatMap(importsOf);

/** `contexts/lending/domain/loan.entity` is ["lending", "domain"]. */
function place(path: string): [context: string, layer: string] | null {
  const [root, context, layer = ""] = path.split("/");
  return root === "contexts" ? [context, layer] : null;
}

const show = (list: Import[]) => list.map((i) => `${i.from} → ${i.to}`);

describe("architecture", () => {
  test("every context has its four layers", () => {
    for (const context of CONTEXTS) {
      for (const layer of Object.keys(ALLOWED)) {
        const found = files.some((path) =>
          path.startsWith(`contexts/${context}/${layer}/`),
        );
        expect(found, `${context}/${layer}`).toBe(true);
      }
    }
    const contexts = files.map((path) => place(path)?.[0]);
    expect(new Set(contexts.filter(Boolean))).toEqual(new Set(CONTEXTS));
  });

  test("the domain and the use cases know neither Convex nor any library", () => {
    const pure = (path: string) =>
      ["domain", "application"].includes(
        place(path)?.[1] ?? path.replace(/^shared\//, "").split("/")[0],
      );
    const wrong = imports.filter(
      ({ from, to, local }) =>
        pure(from) &&
        (!local || !/^(contexts|shared\/(domain|application))\//.test(to)),
    );
    expect(show(wrong)).toEqual([]);
  });

  test("a layer imports inner layers only", () => {
    const wrong = imports.filter(({ from, to }) => {
      const source = place(from);
      const target = place(to);
      if (!source || !target || source[0] !== target[0]) return false;
      const allowed = ALLOWED[source[1]];
      return allowed && ![source[1], ...allowed].includes(target[1]);
    });
    expect(show(wrong)).toEqual([]);
  });

  test("a context is imported through its index only", () => {
    const wrong = imports.filter(({ from, to }) => {
      const target = place(to);
      return target && place(from)?.[0] !== target[0] && target[1] !== "";
    });
    expect(show(wrong)).toEqual([]);
  });

  test("contexts never depend on each other in a circle", () => {
    // Each one may only import those before it in CONTEXTS.
    const wrong = imports.filter(({ from, to }) => {
      const source = place(from);
      const target = place(to);
      if (!source || !target) return false;
      return CONTEXTS.indexOf(target[0]) > CONTEXTS.indexOf(source[0]);
    });
    expect(show(wrong)).toEqual([]);
  });
});
