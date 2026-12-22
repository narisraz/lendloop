import { setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test } from "@playwright/test";
import { accessible, PEOPLE } from "./people";

test("@E1.1-3 a visitor signs in from the public page and reaches the board", async ({
  page,
}) => {
  await setupClerkTestingToken({ page });
  await page.goto("/");
  await page.getByRole("button", { name: "Sign in to lend or borrow" }).click();
  await page.getByLabel("Email address").fill(PEOPLE.Tom);
  // Clerk refuses a code typed before it has finished preparing it.
  const codeReady = page.waitForResponse(/prepare_first_factor/);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await codeReady;
  await page
    .getByLabel(/verification code/i)
    .first()
    .pressSequentially("424242");
  await expect(page).toHaveURL(/\/tools$/);
  await expect(
    page.getByRole("heading", { name: "Tools on the board" }),
  ).toBeVisible();
});

test("@E1.1-4 a visitor who opens a signed-in page is sent to sign in", async ({
  page,
}) => {
  for (const path of [
    "/tools",
    "/listings",
    "/requests",
    "/incoming",
    "/admin",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in/);
  }
  await expect(page.getByLabel("Email address")).toBeVisible();
  await accessible(page);
});
