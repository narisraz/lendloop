import { expect, test, type Page } from "@playwright/test";
import { accessible, arrive, day, makeAdmin, PEOPLE } from "./people";

test.describe.configure({ mode: "serial" });

// A name of its own for each run, so that runs do not see each other's tools.
const run = Date.now().toString(36);
const drill = `Drill ${run}`;
const spade = `Spade ${run}`;
let lea: Page, tom: Page, ada: Page;

test.beforeAll(async ({ browser }) => {
  [lea, tom, ada] = await Promise.all([
    arrive(browser, "Lea"),
    arrive(browser, "Tom"),
    arrive(browser, "Ada"),
  ]);
  makeAdmin("Ada");
});

const card = (page: Page, tool: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: tool }) });

async function list(page: Page, name: string, category: string, text: string) {
  await page.getByRole("button", { name: "List a tool" }).click();
  await page.getByLabel("Name").fill(name);
  await page
    .getByRole("combobox", { name: "Category" })
    .selectOption({ label: category });
  await page.getByLabel("Short description").fill(text);
  await page.getByRole("button", { name: "List tool" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

async function ask(page: Page, tool: string, from: number, to: number) {
  await page.getByRole("button", { name: `Ask to borrow: ${tool}` }).click();
  await page.getByLabel("First day").fill(day(from));
  await page.getByLabel("Last day").fill(day(to));
  await page.getByRole("button", { name: "Send request" }).click();
}

test("@E2.1-1 Lea lists two tools and finds them in My listings", async () => {
  await list(lea, drill, "Power tools", "Two batteries.");
  await list(lea, spade, "Garden", "");
  await lea.getByRole("link", { name: "My listings" }).click();
  await expect(card(lea, drill)).toBeVisible();
  await expect(card(lea, spade)).toBeVisible();
  await accessible(lea);
});

test("@E1.1-1 @E1.1-2 a visitor sees the tools, and nothing about their owner", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("LendLoop", { exact: true })).toBeVisible();
  await expect(
    page.getByText("The tool board for your neighborhood."),
  ).toBeVisible();
  await expect(card(page, drill)).toContainText("Power tools");
  const html = await page.content();
  expect(html).not.toContain("Two batteries");
  expect(html).not.toContain(PEOPLE.Lea);
  await accessible(page);
});

test("@E3.1-2 Tom filters the board by category", async () => {
  await tom.getByRole("button", { name: "Garden" }).click();
  await expect(card(tom, spade)).toBeVisible();
  await expect(card(tom, drill)).toBeHidden();
  await tom.getByRole("button", { name: "All", exact: true }).click();
});

test("@E3.2-1 @E3.2-5 Tom asks for both tools, and is told why a second request fails", async () => {
  await ask(tom, drill, 0, 3);
  await expect(tom.getByRole("status")).toContainText("Request sent to");
  await ask(tom, spade, 5, 6);
  await expect(tom.getByRole("dialog")).toBeHidden();
  await ask(tom, drill, 1, 2);
  await expect(tom.getByRole("dialog").getByRole("alert")).toHaveText(
    "You already asked for this tool on these dates.",
  );
  await tom.keyboard.press("Escape");
});

test("@E2.3-2 @E2.3-3 @E3.1-1 Lea answers, and Tom sees it without reloading", async () => {
  await lea.getByRole("link", { name: "Incoming requests" }).click();
  await lea.getByRole("button", { name: `Approve: ${drill}` }).click();
  await lea.getByRole("button", { name: `Decline: ${spade}` }).click();
  await expect(card(tom, drill)).toContainText("Back on");
  await expect(card(tom, spade)).toContainText("Available");
  await accessible(lea);
  await tom.getByRole("link", { name: "My requests" }).click();
  await expect(card(tom, drill)).toContainText("On loan");
  await expect(card(tom, spade)).toContainText("Declined");
  await accessible(tom);
});

test("@E5.1-1 @E5.1-2 @E5.3-1 n8n tells Lea, then Tom, and the loan shows it", async ({
  request,
}) => {
  test.skip(!process.env.MAILPIT_PORT, "needs the n8n stack");
  for (const [who, subject] of [
    [PEOPLE.Lea, `New request for your ${drill}`],
    [PEOPLE.Tom, `Your request for the ${drill} is approved`],
  ]) {
    await expect
      .poll(
        async () => {
          const response = await request.get(
            `http://127.0.0.1:${process.env.MAILPIT_PORT}/api/v1/messages`,
          );
          const { messages } = (await response.json()) as {
            messages: { Subject: string; To: { Address: string }[] }[];
          };
          return messages
            .filter((mail) => mail.To[0].Address === who)
            .map((mail) => mail.Subject);
        },
        { timeout: 30_000 },
      )
      .toContain(subject);
  }
  await tom.getByRole("button", { name: `Activity: ${drill}` }).click();
  await expect(tom.getByText(/^Approval sent to/)).toBeVisible();
  await expect(tom.getByText(/^Request sent to/)).toBeVisible();
});

test("@E4.1-2 @E4.1-3 Ada sees the loan and vouches for Lea", async () => {
  await ada.getByRole("link", { name: "Admin" }).click();
  await expect(ada.getByRole("rowheader", { name: drill })).toBeVisible();
  await accessible(ada);
  await ada.getByRole("button", { name: "Lenders" }).click();
  const vouch = ada.getByRole("button", {
    name: "Mark as Trusted Lender: Lea",
  });
  const remove = ada.getByRole("button", {
    name: "Remove trusted status: Lea",
  });
  await expect(vouch.or(remove)).toBeVisible();
  if (await vouch.isVisible()) await vouch.click();
  await expect(remove).toBeVisible();
  await tom.getByRole("link", { name: "Tools", exact: true }).click();
  await expect(card(tom, drill)).toContainText("Trusted Lender");
});

test("@E4.1-4 Tom cannot open the admin page", async () => {
  await expect(tom.getByRole("link", { name: "Admin" })).toBeHidden();
  await tom.goto("/admin");
  await expect(tom.getByText("This page is for admins")).toBeVisible();
});

test("@E2.4-1 @E2.2-2 Lea gets the drill back, then deletes both listings", async () => {
  await lea.getByRole("button", { name: `Mark as returned: ${drill}` }).click();
  await expect(card(lea, drill)).toContainText("Returned");
  await lea.getByRole("link", { name: "My listings" }).click();
  for (const tool of [drill, spade]) {
    await lea.getByRole("button", { name: `Delete: ${tool}` }).click();
    await lea.getByRole("button", { name: "Delete listing" }).click();
    await expect(card(lea, tool)).toBeHidden();
  }
  await tom.goto("/tools");
  await expect(tom.getByRole("status")).not.toHaveText("Loading…");
  await expect(card(tom, drill)).toBeHidden();
});
