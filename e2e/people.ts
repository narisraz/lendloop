import { execFileSync } from "node:child_process";
import { clerk } from "@clerk/testing/playwright";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Browser, type Page } from "@playwright/test";

/** Clerk never sends mail to a `+clerk_test` address; its code is 424242. */
export const PEOPLE = {
  Lea: "lea+clerk_test@example.com",
  Tom: "tom+clerk_test@example.com",
  Ada: "ada+clerk_test@example.com",
};
export type Person = keyof typeof PEOPLE;

export async function arrive(browser: Browser, who: Person): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: PEOPLE[who] });
  await page.goto("/tools");
  await expect(
    page.getByRole("heading", { name: "Tools on the board" }),
  ).toBeVisible();
  return page;
}

export function makeAdmin(who: Person) {
  const args = JSON.stringify({ email: PEOPLE[who], role: "admin" });
  execFileSync("npx", ["convex", "run", "members:setRole", args], {
    cwd: "apps/api",
    env: { ...process.env, CONVEX_AGENT_MODE: "anonymous" },
    stdio: ["ignore", "ignore", "pipe"],
  });
}

export const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

export async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    // Clerk's own "Secured by" line is too pale, and is not ours to restyle.
    .exclude(".cl-footer")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
}
