import { afterEach, expect, test } from "vitest";
import { api } from "../../../convex/_generated/api";
import { code, setup, teardown, TODAY } from "../../testing/backend";

afterEach(teardown);

test("a visitor gets names and categories, nothing else @E1.1-2", async () => {
  const { t } = await setup();
  expect(await t.query(api.catalog.listPublic, {})).toEqual([
    { name: "Cordless drill", category: "power_tools" },
  ]);
});

test("every other function refuses a visitor @E1.1-5", async () => {
  const { t, toolId, drill, ask } = await setup();
  const loanId = await ask("2027-01-05", "2027-01-06");
  const user = await t.run((ctx) => ctx.db.query("users").first());
  const calls = {
    "members.store": () => t.mutation(api.members.store, {}),
    "members.listLenders": () => t.query(api.members.listLenders, {}),
    "members.me": () => t.query(api.members.me, {}),
    "members.setTrustedLender": () =>
      t.mutation(api.members.setTrustedLender, {
        userId: user!._id,
        trusted: true,
      }),
    "catalog.list": () => t.query(api.catalog.list, { today: TODAY }),
    "catalog.listMine": () => t.query(api.catalog.listMine, {}),
    "catalog.create": () => t.mutation(api.catalog.create, drill),
    "catalog.update": () =>
      t.mutation(api.catalog.update, { toolId, ...drill }),
    "catalog.remove": () => t.mutation(api.catalog.remove, { toolId }),
    "catalog.removeAsAdmin": () =>
      t.mutation(api.catalog.removeAsAdmin, { toolId }),
    "lending.request": () => ask("2027-01-10", "2027-01-11", t as never),
    "lending.approve": () => t.mutation(api.lending.approve, { loanId }),
    "lending.decline": () => t.mutation(api.lending.decline, { loanId }),
    "lending.cancel": () => t.mutation(api.lending.cancel, { loanId }),
    "lending.markReturned": () =>
      t.mutation(api.lending.markReturned, { loanId }),
    "lending.listMine": () => t.query(api.lending.listMine, {}),
    "lending.listIncoming": () => t.query(api.lending.listIncoming, {}),
    "lending.listAll": () => t.query(api.lending.listAll, {}),
  };
  for (const [name, call] of Object.entries(calls)) {
    await expect(call(), name).rejects.toMatchObject(code("UNAUTHENTICATED"));
  }
});

test("a listed tool appears in the owner's listings only @E2.1-1", async () => {
  const { lender, borrower, drill } = await setup();
  expect(await lender.query(api.catalog.listMine, {})).toMatchObject([drill]);
  expect(await borrower.query(api.catalog.listMine, {})).toEqual([]);
});

test("bad names and long descriptions are refused @E2.1-2", async () => {
  const { lender, drill } = await setup();
  for (const bad of [
    { name: " a " },
    { name: "a".repeat(61) },
    { description: "a".repeat(301) },
  ]) {
    await expect(
      lender.mutation(api.catalog.create, { ...drill, ...bad }),
    ).rejects.toMatchObject(code("INVALID"));
  }
});

test("the owner edits their listing @E2.2-1", async () => {
  const { lender, toolId, drill } = await setup();
  await lender.mutation(api.catalog.update, {
    toolId,
    ...drill,
    name: "  Big drill ",
  });
  expect(await lender.query(api.catalog.listMine, {})).toMatchObject([
    { name: "Big drill" },
  ]);
});

test("a deleted listing leaves every board @E2.2-2", async () => {
  const { t, lender, toolId } = await setup();
  await lender.mutation(api.catalog.remove, { toolId });
  expect(await t.query(api.catalog.listPublic, {})).toEqual([]);
  expect(await lender.query(api.catalog.list, { today: TODAY })).toEqual([]);
  expect(await lender.query(api.catalog.listMine, {})).toEqual([]);
});

test("nobody edits or deletes someone else's listing, admins included @E2.2-3", async () => {
  const { borrower, admin, toolId, drill } = await setup();
  for (const who of [borrower, admin]) {
    await expect(
      who.mutation(api.catalog.update, { toolId, ...drill }),
    ).rejects.toMatchObject(code("FORBIDDEN"));
    await expect(
      who.mutation(api.catalog.remove, { toolId }),
    ).rejects.toMatchObject(code("FORBIDDEN"));
  }
});

test("a tool with an approved loan cannot be deleted by its owner @E2.2-4", async () => {
  const { lender, toolId, lend } = await setup();
  const loanId = await lend(TODAY, "2027-01-06");
  await expect(
    lender.mutation(api.catalog.remove, { toolId }),
  ).rejects.toMatchObject(code("CONFLICT"));
  await lender.mutation(api.lending.markReturned, { loanId });
  await lender.mutation(api.catalog.remove, { toolId });
});

test("deleting a tool declines its pending requests @E2.2-5", async () => {
  const { lender, borrower, toolId, ask } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await lender.mutation(api.catalog.remove, { toolId });
  expect(await borrower.query(api.lending.listMine, {})).toMatchObject([
    { status: "declined", toolName: "Cordless drill" },
  ]);
});

test("the board shows what is free and when the rest is due back @E3.1-1", async () => {
  const { borrower, lend } = await setup();
  const due = async (today: string) =>
    (await borrower.query(api.catalog.list, { today }))[0].dueBack;
  await lend("2027-01-05", "2027-01-08");
  expect(await due("2027-01-04")).toBeNull();
  expect(await due("2027-01-05")).toBe("2027-01-08");
});

test("the board never gives an email or an owner id @E3.1-1", async () => {
  const { borrower } = await setup();
  const [tool] = await borrower.query(api.catalog.list, { today: TODAY });
  expect(tool).not.toHaveProperty("ownerId");
  expect(JSON.stringify(tool)).not.toContain("@");
});

test("the board filters by category @E3.1-2", async () => {
  const { lender, borrower, drill } = await setup();
  await lender.mutation(api.catalog.create, {
    ...drill,
    name: "Tent",
    category: "camping",
  });
  const found = await borrower.query(api.catalog.list, {
    today: TODAY,
    category: "camping",
  });
  expect(found.map((tool) => tool.name)).toEqual(["Tent"]);
});

test("an admin removes any listing @E4.1-1", async () => {
  const { t, admin, borrower, toolId, ask } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await admin.mutation(api.catalog.removeAsAdmin, { toolId });
  expect(await t.query(api.catalog.listPublic, {})).toEqual([]);
  expect(await borrower.query(api.lending.listMine, {})).toMatchObject([
    { status: "declined" },
  ]);
});
