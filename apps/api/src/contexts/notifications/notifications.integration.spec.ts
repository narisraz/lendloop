import { afterEach, expect, test, vi } from "vitest";
import { api } from "../../../convex/_generated/api";
import { sign, verify } from "./infrastructure/signature";
import {
  SECRETS,
  setToday,
  setup,
  teardown,
  TODAY,
} from "../../testing/backend";

afterEach(teardown);

type Backend = Awaited<ReturnType<typeof setup>>;

async function call(
  t: Backend["t"],
  path: string,
  data: unknown = {},
  secret = SECRETS.toConvex,
) {
  const body = JSON.stringify(data);
  const at = String(Date.now());
  return t.fetch(path, {
    method: "POST",
    headers: {
      "x-lendloop-timestamp": at,
      "x-lendloop-signature": await sign(secret, at, body),
    },
    body,
  });
}

const overdue = async (t: Backend["t"]) =>
  (await (await call(t, "/n8n/overdue")).json()).reminders as { key: string }[];

test("a new request notifies the lender @E5.1-1", async () => {
  const { ask, flush, messages } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await flush();
  expect(messages()).toMatchObject([
    { type: "requested", recipient: { name: "Lea" } },
  ]);
});

test("each later step notifies the right person @E5.1-2", async () => {
  const { lender, borrower, ask, lend, flush, messages } = await setup();
  await lender.mutation(api.lending.markReturned, {
    loanId: await lend(TODAY, TODAY),
  });
  await lender.mutation(api.lending.decline, {
    loanId: await ask("2027-01-10", "2027-01-10"),
  });
  await borrower.mutation(api.lending.cancel, {
    loanId: await ask("2027-01-12", "2027-01-12"),
  });
  await flush();
  const told = messages().map((m) => `${m.type}:${m.recipient.name}`);
  for (const line of [
    "approved:Tom",
    "returned:Tom",
    "declined:Tom",
    "cancelled:Lea",
  ]) {
    expect(told).toContain(line);
  }
});

test("a message holds only what it needs @E5.1-3", async () => {
  const { ask, flush, messages } = await setup();
  const loanId = await ask("2027-01-05", "2027-01-06");
  await flush();
  expect(messages()).toEqual([
    {
      key: `${loanId}:requested`,
      type: "requested",
      toolName: "Cordless drill",
      startDate: "2027-01-05",
      endDate: "2027-01-06",
      recipient: { name: "Lea", email: "lea@example.test" },
    },
  ]);
});

test("each message is signed @E5.1-4", async () => {
  const { ask, flush, n8n } = await setup();
  await ask("2027-01-05", "2027-01-06");
  await flush();
  const init = n8n.mock.calls[0][1];
  const headers = new Headers(init.headers);
  const at = headers.get("x-lendloop-timestamp");
  expect(
    await verify(
      SECRETS.toN8n,
      at,
      headers.get("x-lendloop-signature"),
      String(init.body),
      Number(at),
    ),
  ).toBe(true);
});

test("a failed delivery is retried, then shown as failed @E5.1-5 @E5.3-1", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { borrower, ask, flush, n8n } = await setup();
  n8n.mockImplementation(async () => new Response("down", { status: 500 }));
  await ask("2027-01-05", "2027-01-06");
  await flush();
  expect(n8n).toHaveBeenCalledTimes(5);
  const [loan] = await borrower.query(api.lending.listMine, {});
  expect(loan.activity).toMatchObject([
    { type: "requested", status: "failed" },
  ]);
});

test("a delivery that recovers is sent once more, then confirmed @E5.1-5 @E5.3-1", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { t, borrower, ask, flush, n8n } = await setup();
  n8n.mockImplementationOnce(async () => new Response("down", { status: 500 }));
  const loanId = await ask("2027-01-05", "2027-01-06");
  await flush();
  expect(n8n).toHaveBeenCalledTimes(2);
  await call(t, "/n8n/confirm", { key: `${loanId}:requested`, status: "sent" });
  const [loan] = await borrower.query(api.lending.listMine, {});
  expect(loan.activity).toMatchObject([{ type: "requested", status: "sent" }]);
});

test("only late loans that are not returned get a reminder @E5.2-1", async () => {
  const { t, lender, lend, ask } = await setup();
  const back = await lend(TODAY, TODAY);
  await lender.mutation(api.lending.markReturned, { loanId: back });
  const late = await lend(TODAY, "2027-01-05");
  await ask("2027-01-06", "2027-01-06");
  setToday("2027-01-05");
  expect(await overdue(t)).toEqual([]);
  setToday("2027-01-06");
  expect(await overdue(t)).toEqual([
    {
      key: `${late}:overdue:2027-01-06`,
      toolName: "Cordless drill",
      endDate: "2027-01-05",
      recipient: { name: "Tom", email: "tom@example.test" },
    },
  ]);
});

test("one reminder a day, even when the workflow runs twice @E5.2-2", async () => {
  const { t, lend } = await setup();
  await lend(TODAY, "2027-01-05");
  setToday("2027-01-06");
  const [first] = await overdue(t);
  // The first run stopped before sending: the second run picks up the same key.
  expect(await overdue(t)).toMatchObject([{ key: first.key }]);
  await call(t, "/n8n/confirm", { key: first.key, status: "sent" });
  expect(await overdue(t)).toEqual([]);
  setToday("2027-01-07");
  expect(await overdue(t)).toHaveLength(1);
  const rows = await t.run((ctx) => ctx.db.query("notifications").collect());
  expect(rows.filter((row) => row.type === "overdue")).toHaveLength(2);
});

test("repeating a write-back changes nothing @E5.2-3", async () => {
  const { t, lend } = await setup();
  await lend(TODAY, "2027-01-05");
  setToday("2027-01-06");
  const [{ key }] = await overdue(t);
  const row = () =>
    t.run(async (ctx) =>
      (await ctx.db.query("notifications").collect()).find(
        (n) => n.key === key,
      ),
    );
  expect((await call(t, "/n8n/confirm", { key, status: "sent" })).status).toBe(
    200,
  );
  const before = await row();
  expect(before).toMatchObject({ status: "sent" });
  vi.advanceTimersByTime(60_000);
  expect((await call(t, "/n8n/confirm", { key, status: "sent" })).status).toBe(
    200,
  );
  expect(
    (await call(t, "/n8n/confirm", { key, status: "failed" })).status,
  ).toBe(200);
  expect(await row()).toEqual(before);
});

test("the write-back refuses a bad body and an unknown key @E5.2-3", async () => {
  const { t } = await setup();
  expect(
    (await call(t, "/n8n/confirm", { key: 1, status: "sent" })).status,
  ).toBe(400);
  expect((await call(t, "/n8n/confirm", null)).status).toBe(400);
  expect(
    (await call(t, "/n8n/confirm", { key: "nope", status: "sent" })).status,
  ).toBe(404);
});

test("both endpoints refuse unsigned and badly signed calls @E5.2-4", async () => {
  const { t } = await setup();
  for (const path of ["/n8n/overdue", "/n8n/confirm"]) {
    expect((await t.fetch(path, { method: "POST", body: "{}" })).status).toBe(
      401,
    );
    expect((await call(t, path, {}, SECRETS.toN8n)).status).toBe(401);
  }
});
