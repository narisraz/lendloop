import { afterEach, expect, test } from "vitest";
import { api } from "./_generated/api";
import { code, setup, teardown, TODAY } from "./setup.testing";

afterEach(teardown);

const idOf = (t: Awaited<ReturnType<typeof setup>>["t"], name: string) =>
  t.run(
    async (ctx) =>
      (await ctx.db.query("users").collect()).find((u) => u.name === name)!._id,
  );

test("the Trusted Lender badge shows on the lender's tools @E4.1-3", async () => {
  const { t, admin, borrower } = await setup();
  const trusted = async () =>
    (await borrower.query(api.tools.list, { today: TODAY }))[0].trustedLender;
  expect(await trusted()).toBe(false);
  await admin.mutation(api.users.setTrustedLender, {
    userId: await idOf(t, "Lea"),
    trusted: true,
  });
  expect(await trusted()).toBe(true);
});

test("the server refuses admin actions to everyone else @E4.1-4", async () => {
  const { t, lender, toolId } = await setup();
  const userId = await idOf(t, "Lea");
  await expect(
    lender.mutation(api.tools.removeAsAdmin, { toolId }),
  ).rejects.toMatchObject(code("FORBIDDEN"));
  await expect(lender.query(api.users.listLenders, {})).rejects.toMatchObject(
    code("FORBIDDEN"),
  );
  await expect(lender.query(api.loans.listAll, {})).rejects.toMatchObject(
    code("FORBIDDEN"),
  );
  await expect(
    lender.mutation(api.users.setTrustedLender, { userId, trusted: true }),
  ).rejects.toMatchObject(code("FORBIDDEN"));
});

test("signing in again never changes a role @E4.1-5", async () => {
  const { lender, admin } = await setup();
  await lender.mutation(api.users.store, {});
  await admin.mutation(api.users.store, {});
  expect(await lender.query(api.users.me, {})).toMatchObject({ role: "user" });
  expect(await admin.query(api.users.me, {})).toMatchObject({ role: "admin" });
});

test("the role change is an internal function @E4.1-5", async () => {
  const { setRole } = await import("./users");
  expect(setRole).toHaveProperty("isInternal", true);
  expect(setRole).not.toHaveProperty("isPublic");
});

test("the admin list holds lenders, without their email @E4.1-3", async () => {
  const { admin } = await setup();
  const lenders = await admin.query(api.users.listLenders, {});
  expect(lenders).toMatchObject([
    { name: "Lea", toolCount: 1, trustedLender: false },
  ]);
  expect(JSON.stringify(lenders)).not.toContain("@");
});
