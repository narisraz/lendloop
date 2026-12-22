// For every criterion of docs/acceptance/criteria.md, the tests that carry its
// tag (@E2.3-6) and whether they passed.
//
//   npm run acceptance         runs the tests and prints the matrix
//   npm run acceptance:check   also fails if a criterion has no test, or if a
//                              tag matches no criterion
//
// Results of `npm run test:n8n` and `npm run test:e2e` count when they exist.
// CI runs everything, then checks the matrix.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = "acceptance-results";
const TAG = /@(E\d+\.\d+-\d+)\b/g;
const args = new Set(process.argv.slice(2));

interface Result {
  title: string;
  file: string;
  passed: boolean;
}

const UNIT = `${OUT}/vitest.json`;
const N8N = `${OUT}/n8n.json`;

function runUnitTests() {
  mkdirSync(OUT, { recursive: true });
  if (args.has("--run")) {
    try {
      execFileSync(
        "npx",
        ["vitest", "run", "--reporter=json", `--outputFile=../../${UNIT}`],
        { cwd: "apps/api", stdio: ["ignore", "ignore", "inherit"] },
      );
    } catch {
      // A failing test: the JSON says which one, and the matrix shows it.
    }
  }
}

function vitestResults(path: string): Result[] {
  if (!existsSync(path)) return [];
  const json = JSON.parse(readFileSync(path, "utf8")) as {
    testResults: {
      name: string;
      assertionResults: { fullName: string; status: string }[];
    }[];
  };
  return json.testResults.flatMap((file) =>
    file.assertionResults.map((test) => ({
      title: test.fullName,
      file: file.name.split("/").pop()!,
      passed: test.status === "passed",
    })),
  );
}

interface Suite {
  file: string;
  specs?: { title: string; ok: boolean }[];
  suites?: Suite[];
}

function e2eResults(): Result[] {
  const path = "e2e/results.json";
  if (!existsSync(path)) return [];
  const walk = (suite: Suite): Result[] => [
    ...(suite.specs ?? []).map((spec) => ({
      title: spec.title,
      file: suite.file,
      passed: spec.ok,
    })),
    ...(suite.suites ?? []).flatMap(walk),
  ];
  const json = JSON.parse(readFileSync(path, "utf8")) as { suites: Suite[] };
  return json.suites.flatMap(walk);
}

const criteria = [
  ...readFileSync("docs/acceptance/criteria.md", "utf8").matchAll(
    /^- `(E\d+\.\d+-\d+)` (.+)$/gm,
  ),
].map(([, id, text]) => ({ id, text }));
runUnitTests();
const results = [
  ...vitestResults(UNIT),
  ...vitestResults(N8N),
  ...e2eResults(),
];
const tagsOf = (title: string) => [...title.matchAll(TAG)].map((m) => m[1]);

const uncovered: string[] = [];
const red: string[] = [];
const rows = criteria.map(({ id, text }) => {
  const tests = results.filter((r) => tagsOf(r.title).includes(id));
  let state = "✅ proven";
  if (!tests.length) {
    uncovered.push(id);
    state = "🕳️ no test";
  } else if (tests.some((t) => !t.passed)) {
    red.push(id);
    state = "❌ red";
  }
  const files = [...new Set(tests.map((t) => t.file))].join(", ") || "·";
  return `| **${id}** ${text} | ${files} | ${state} |`;
});

const known = new Set(criteria.map((c) => c.id));
const unknown = [
  ...new Set(
    results.flatMap((r) => tagsOf(r.title)).filter((t) => !known.has(t)),
  ),
];
const markdown = [
  "# Acceptance matrix",
  "",
  `${criteria.length - uncovered.length - red.length} of ${criteria.length} criteria proven.`,
  "",
  "| Criterion | Tests | State |",
  "| --- | --- | --- |",
  ...rows,
  "",
].join("\n");
writeFileSync(`${OUT}/matrix.md`, markdown);
console.log(markdown);

if (uncovered.length) console.error(`No test: ${uncovered.join(", ")}`);
if (unknown.length) console.error(`Unknown tags: ${unknown.join(", ")}`);
const failed = results.some((r) => !r.passed);
if (failed || (args.has("--check") && (uncovered.length || unknown.length))) {
  process.exit(1);
}
