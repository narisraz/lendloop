import { afterEach, expect, test } from "vitest";
import { api } from "./_generated/api";
import { code, setup, teardown, TODAY } from "./setup.testing";

afterEach(teardown);

test("a visitor gets names and categories, nothing else @E1.1-2", async () => {
  const { t } = await setup();
  expect(await t.query(api.tools.listPublic, {})).toEqual([
    { name: "Cordless drill", category: "power_tools" },
  ]);
});

test("every other function refuses a visitor @E1.1-5", async () => {
  const { t, toolId, drill, ask } = await setup();
  const loanId = await ask("2027-01-05", "2027-01-06");
  const user = await t.run((ctx) => ctx.db.query("users").first());
  const calls = {
    "users.store": () => t.mutation(api.users.store, {}),
    "users.listLenders": () => t.query(api.users.listLenders, {}),
    "users.me": () => t.query(api.users.me, {}),
    "users.setTrustedLender": () =>
      t.mutation(api.users.setTrustedLender, {
        userId: user!._id,
        trusted: true,
      }),
    "tools.list": () => t.query(api.tools.list, { today: TODAY }),
    "tools.listMine": () => t.query(api.tools.listMine, {}),
    "tools.create": () => t.mutation(api.tools.create, drill),
    "tools.update": () => t.mutation(api.tools.update, { toolId, ...drill }),
    "tools.remove": () => t.mutation(api.tools.remove, { toolId }),
    "tools.removeAsAdmin": () =>
      t.mutation(api.tools.removeAsAdmin, { toolId }),
    "loans.request": () => ask("2027-01-10", "2027-01-11", t as never),
    "loans.approve": () => t.mutation(api.loans.approve, { loanId }),
    "loans.decline": () => t.mutation(api.loans.decline, { loanId }),
    "loans.cancel": () => t.mutation(api.loans.cancel, { loanId }),
    "loans.markReturned": () => t.mutation(api.loans.markReturned, { loanId }),
    "loans.listMine": () => t.query(api.loans.listMine, {}),
    "loans.listIncoming": () => t.query(api.loans.listIncoming, {}),
    "loans.listAll": () => t.query(api.loans.listAll, {}),
  };
  for (const [name, call] of Object.entries(calls)) {
    await expect(call(), name).rejects.toMatchObject(code("UNAUTHENTICATED"));
  }
});

test("a listed tool appears in the owner's listings only @E2.1-1", async () => {
  const { lender, borrower, drill } = await setup();
  expect(await lender.query(api.tools.listMine, {})).toMatchObject([drill]);
  expect(await borrower.query(api.tools.listMine, {})).toEqual([]);
});

test("bad names and long descriptions are refused @E2.1-2", async () => {
  const { lender, drill } = await setup();
  for (const bad of [
    { name: " a " },
    { name: "a".repeat(61) },
    { description: "a".repeat(301) },
  ]) {
    await expect(
      lender.mutation(api.tools.create, { ...drill, ...bad }),
    ).rejects.toMatchObject(code("INVALID"));
  }
});

test("the owner edits their listing @E2.2-1", async () => {
  const { lender, toolId, drill } = await setup();
  await lender.mutation(api.tools.update, {
    toolId,
    ...drill,
    name: "  Big drill ",
  });
  expect(await lender.query(api.tools.listMine, {})).toMatchObject([
    { name: "Big drill" },
  ]);
});

test("a deleted listing leaves every board @E2.2-2", async () => {
  const { t, lender, toolId } = await setup();
  await lender.mutation(api.tools.remove, { toolId });
  expect(await t.query(api.tools.listPublic, {})).toEqual([]);
  expect(await lender.query(api.tools.list, { today: TODAY })).toEqual([]);
  expect(await lender.query(api.tools.listMine, {})).toEqual([]);
});

test("nobody edits or deletes someone else's listing, admins included @E2.2-3", async () => {
  const { borrower, admin, toolId, drill } = await setup();
  for (const who of [borrower, admin]) {
    await expect(
      who.mutation(api.tools.update, { toolId, ...drill }),
    ).rejects.toMatchObject(code("FORBIDDEN"));
    await expect(
      who.mutation(api.tools.remove, { toolId }),
    ).rejects.toMatchObject(code("FORBIDDEN"));
  }
});

test("a tool with an approved loan cannot be deleted by its owner @E2.2-4", async () => {
  const { lender, toolId, lend } = await setup();
  const loanId = await lend(TODAY, "2027-01-06");
  await expect(
    lender.mutation(api.tools.remove, { toolId }),
  ).rejects.toMatchObject(code("CONFLICT"));
  await lender.mutation(api.loans.markReturned, { loanId });
  await lender.mutation(api.tools.remove, { toolId });
});

test("deleting a tool declines its pending requests @E2.2-5", async () => {
  const { lender, borrower, toolId, ask } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await lender.mutation(api.tools.remove, { toolId });
  expect(await borrower.query(api.loans.listMine, {})).toMatchObject([
    { status: "declined", toolName: "Cordless drill" },
  ]);
});

test("the board shows what is free and when the rest is due back @E3.1-1", async () => {
  const { borrower, lend } = await setup();
  const due = async (today: string) =>
    (await borrower.query(api.tools.list, { today }))[0].dueBack;
  await lend("2027-01-05", "2027-01-08");
  expect(await due("2027-01-04")).toBeNull();
  expect(await due("2027-01-05")).toBe("2027-01-08");
});

test("the board never gives an email or an owner id @E3.1-1", async () => {
  const { borrower } = await setup();
  const [tool] = await borrower.query(api.tools.list, { today: TODAY });
  expect(tool).not.toHaveProperty("ownerId");
  expect(JSON.stringify(tool)).not.toContain("@");
});

test("the board filters by category @E3.1-2", async () => {
  const { lender, borrower, drill } = await setup();
  await lender.mutation(api.tools.create, {
    ...drill,
    name: "Tent",
    category: "camping",
  });
  const found = await borrower.query(api.tools.list, {
    today: TODAY,
    category: "camping",
  });
  expect(found.map((tool) => tool.name)).toEqual(["Tent"]);
});

test("an admin removes any listing @E4.1-1", async () => {
  const { t, admin, borrower, toolId, ask } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await admin.mutation(api.tools.removeAsAdmin, { toolId });
  expect(await t.query(api.tools.listPublic, {})).toEqual([]);
  expect(await borrower.query(api.loans.listMine, {})).toMatchObject([
    { status: "declined" },
  ]);
});
