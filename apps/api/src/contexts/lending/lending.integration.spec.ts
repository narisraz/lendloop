import { afterEach, expect, test } from "vitest";
import { api } from "../../../convex/_generated/api";
import { code, setToday, setup, teardown, TODAY } from "../../testing/backend";

afterEach(teardown);

test("a request shows for its borrower and the owner, and for no one else @E2.3-1 @E3.2-1 @E3.3-1", async () => {
  const { lender, borrower, other, ask } = await setup();
  await ask("2027-01-05", "2027-01-06");
  const expected = [
    {
      toolName: "Cordless drill",
      borrowerName: "Tom",
      status: "pending",
      startDate: "2027-01-05",
      endDate: "2027-01-06",
    },
  ];
  expect(await borrower.query(api.lending.listMine, {})).toMatchObject(
    expected,
  );
  expect(await lender.query(api.lending.listIncoming, {})).toMatchObject(
    expected,
  );
  expect(await lender.query(api.lending.listMine, {})).toEqual([]);
  expect(await borrower.query(api.lending.listIncoming, {})).toEqual([]);
  expect(await other.query(api.lending.listMine, {})).toEqual([]);
  expect(await other.query(api.lending.listIncoming, {})).toEqual([]);
});

test("the owner approves a request @E2.3-2", async () => {
  const { borrower, lend } = await setup();
  await lend("2027-01-05", "2027-01-06");
  expect(await borrower.query(api.lending.listMine, {})).toMatchObject([
    { status: "approved" },
  ]);
});

test("the owner declines a request @E2.3-3", async () => {
  const { lender, borrower, ask } = await setup();
  const loanId = await ask("2027-01-05", "2027-01-06");
  await lender.mutation(api.lending.decline, { loanId });
  expect(await borrower.query(api.lending.listMine, {})).toMatchObject([
    { status: "declined" },
  ]);
});

test("nobody but the owner answers, admins included @E2.3-4", async () => {
  const { borrower, other, admin, ask } = await setup();
  const loanId = await ask("2027-01-05", "2027-01-06");
  for (const who of [borrower, other, admin]) {
    await expect(
      who.mutation(api.lending.approve, { loanId }),
    ).rejects.toMatchObject(code("FORBIDDEN"));
    await expect(
      who.mutation(api.lending.decline, { loanId }),
    ).rejects.toMatchObject(code("FORBIDDEN"));
  }
});

test("an answer is final @E2.3-5", async () => {
  const { lender, lend } = await setup();
  const loanId = await lend("2027-01-05", "2027-01-06");
  await expect(
    lender.mutation(api.lending.approve, { loanId }),
  ).rejects.toMatchObject(code("CONFLICT"));
  await expect(
    lender.mutation(api.lending.decline, { loanId }),
  ).rejects.toMatchObject(code("CONFLICT"));
});

test("an overlapping approval is refused @E2.3-6", async () => {
  const { t, lender, other, ask, lend } = await setup();
  await lend("2027-01-05", "2027-01-08");
  // Written directly: the app itself no longer lets this request exist.
  const loanId = await t.run(async (ctx) => {
    const first = (await ctx.db.query("loans").first())!;
    const { _id, _creationTime, ...rest } = first;
    void _id;
    void _creationTime;
    return ctx.db.insert("loans", {
      ...rest,
      startDate: "2027-01-08",
      endDate: "2027-01-09",
      status: "pending",
    });
  });
  await expect(
    lender.mutation(api.lending.approve, { loanId }),
  ).rejects.toMatchObject(code("CONFLICT"));
  const free = await ask("2027-01-09", "2027-01-10", other);
  await lender.mutation(api.lending.approve, { loanId: free });
});

test("approving declines the requests for the same days only @E2.3-7", async () => {
  const { lender, other, ask } = await setup();
  const loanId = await ask("2027-01-05", "2027-01-08");
  await ask("2027-01-08", "2027-01-09", other);
  await ask("2027-01-20", "2027-01-21", other);
  await lender.mutation(api.lending.approve, { loanId });
  expect(await other.query(api.lending.listMine, {})).toMatchObject([
    { startDate: "2027-01-20", status: "pending" },
    { startDate: "2027-01-08", status: "declined" },
  ]);
});

test("a returned tool is available again @E2.4-1", async () => {
  const { lender, borrower, lend, ask } = await setup();
  const loanId = await lend(TODAY, "2027-01-08");
  await lender.mutation(api.lending.markReturned, { loanId });
  expect(
    await borrower.query(api.catalog.list, { today: TODAY }),
  ).toMatchObject([{ dueBack: null }]);
  await ask("2027-01-05", "2027-01-06");
});

test("only the owner confirms a return, and only once it has started @E2.4-2", async () => {
  const { lender, borrower, lend } = await setup();
  const loanId = await lend("2027-01-05", "2027-01-08");
  await expect(
    lender.mutation(api.lending.markReturned, { loanId }),
  ).rejects.toMatchObject(code("CONFLICT"));
  setToday("2027-01-05");
  await expect(
    borrower.mutation(api.lending.markReturned, { loanId }),
  ).rejects.toMatchObject(code("FORBIDDEN"));
  await lender.mutation(api.lending.markReturned, { loanId });
});

test("a late tool stays unavailable @E2.4-3", async () => {
  const { borrower, other, lend, ask } = await setup();
  await lend(TODAY, "2027-01-05");
  setToday("2027-01-09");
  expect(
    await borrower.query(api.catalog.list, { today: "2027-01-09" }),
  ).toMatchObject([{ dueBack: "2027-01-05" }]);
  await expect(ask("2027-01-09", "2027-01-10", other)).rejects.toMatchObject(
    code("CONFLICT"),
  );
});

test("bad dates are refused @E3.2-2", async () => {
  const { ask } = await setup();
  for (const [start, end] of [
    ["2027-01-08", "2027-01-07"],
    ["2027-01-03", "2027-01-07"],
    ["2027-02-29", "2027-03-01"],
  ]) {
    await expect(ask(start, end), start).rejects.toMatchObject(code("INVALID"));
  }
  await ask(TODAY, TODAY);
});

test("nobody borrows their own tool @E3.2-3", async () => {
  const { lender, ask } = await setup();
  await expect(ask("2027-01-05", "2027-01-06", lender)).rejects.toMatchObject(
    code("INVALID"),
  );
});

test("dates of an approved loan are refused @E3.2-4", async () => {
  const { other, lend, ask } = await setup();
  await lend("2027-01-05", "2027-01-08");
  await expect(ask("2027-01-08", "2027-01-09", other)).rejects.toMatchObject(
    code("CONFLICT"),
  );
});

test("asking twice for the same days is refused @E3.2-5", async () => {
  const { other, ask } = await setup();
  await ask("2027-01-05", "2027-01-08");
  await expect(ask("2027-01-06", "2027-01-07")).rejects.toMatchObject(
    code("CONFLICT"),
  );
  await ask("2027-01-06", "2027-01-07", other);
});

test("the borrower cancels until the loan starts @E3.3-2", async () => {
  const { lender, borrower, ask, lend } = await setup();
  await borrower.mutation(api.lending.cancel, {
    loanId: await ask("2027-01-05", "2027-01-06"),
  });
  const loanId = await lend("2027-01-05", "2027-01-06");
  await expect(
    lender.mutation(api.lending.cancel, { loanId }),
  ).rejects.toMatchObject(code("FORBIDDEN"));
  await borrower.mutation(api.lending.cancel, { loanId });
  const started = await lend(TODAY, "2027-01-06");
  await expect(
    borrower.mutation(api.lending.cancel, { loanId: started }),
  ).rejects.toMatchObject(code("CONFLICT"));
});

test("an admin sees every loan @E4.1-2", async () => {
  const { admin, other, ask } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await ask("2027-01-05", "2027-01-06", other);
  expect(await admin.query(api.lending.listAll, {})).toHaveLength(2);
});
