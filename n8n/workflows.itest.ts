// Runs against a real n8n and a real mail server: see `npm run test:n8n`.
// Only Convex is replaced, by a small server that checks what n8n sends it.
import { execFile } from "node:child_process";
import { createServer, type Server } from "node:http";
import { promisify } from "node:util";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { sign, verify } from "../apps/api/src/contexts/notifications";

const need = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing`);
  return value;
};
const HOOK = `http://127.0.0.1:${need("N8N_PORT")}/webhook/lendloop`;
const MAIL = `http://127.0.0.1:${need("MAILPIT_PORT")}/api/v1`;
const run = `${Date.now()}`;
const wait = { timeout: 25_000, interval: 300 };

type Call = { path: string; body: string; signed: boolean };
const calls: Call[] = [];
let reminders: unknown[] = [];
let convex: Server;

beforeAll(async () => {
  convex = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", async () => {
      const header = (name: string) => String(request.headers[name] ?? "");
      const signed = await verify(
        need("N8N_TO_CONVEX_SECRET"),
        header("x-lendloop-timestamp"),
        header("x-lendloop-signature"),
        body,
        Date.now(),
      );
      calls.push({ path: request.url ?? "", body, signed });
      response.setHeader("content-type", "application/json");
      response.end(
        JSON.stringify(
          request.url === "/n8n/overdue" ? { reminders } : { ok: true },
        ),
      );
    });
  });
  await new Promise<void>((done) => convex.listen(3211, "0.0.0.0", done));
});
afterAll(() => new Promise((done) => convex.close(done)));

const event = (name: string, email = `${name}@example.com`) => ({
  key: `${run}-${name}:approved`,
  type: "approved",
  toolName: "Scie à métaux",
  startDate: "2026-12-24",
  endDate: "2026-12-26",
  recipient: { name: "Tom", email },
});

async function post(
  data: unknown,
  options: { secret?: string; at?: number } = {},
) {
  const body = JSON.stringify(data);
  const timestamp = String(options.at ?? Date.now());
  const secret = options.secret ?? need("CONVEX_TO_N8N_SECRET");
  const response = await fetch(HOOK, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-lendloop-timestamp": timestamp,
      "x-lendloop-signature": await sign(secret, timestamp, body),
    },
    body,
  });
  return response.status;
}

type Mail = { Subject: string; Snippet: string; To: { Address: string }[] };
async function mailsTo(address: string): Promise<Mail[]> {
  const query = encodeURIComponent(`to:"${address}"`);
  const response = await fetch(`${MAIL}/search?query=${query}`);
  const { messages } = (await response.json()) as { messages: Mail[] };
  // The search also finds addresses that contain this one.
  return messages.filter((mail) => mail.To[0]?.Address === address);
}
const confirmations = (key: string) =>
  calls
    .filter((call) => call.path === "/n8n/confirm" && call.body.includes(key))
    .map((call) => ({ signed: call.signed, ...JSON.parse(call.body) }));

test("@E5.1-4 a signed event is sent, then confirmed to Convex with a signature", async () => {
  const data = event("signed");
  expect(await post(data)).toBe(202);
  await vi.waitFor(
    () =>
      expect(confirmations(data.key)).toEqual([
        { signed: true, key: data.key, status: "sent" },
      ]),
    wait,
  );
  const mails = await mailsTo(data.recipient.email);
  expect(mails.map((mail) => mail.Subject)).toEqual([
    "Your request for the Scie à métaux is approved",
  ]);
});

test("@E5.1-4 a forged, stale or unsigned event is refused and sends nothing", async () => {
  const data = event("forged");
  expect(await post(data, { secret: "wrong" })).toBe(401);
  expect(await post(data, { at: Date.now() - 6 * 60_000 })).toBe(401);
  const unsigned = await fetch(HOOK, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  expect(unsigned.status).toBe(401);
  // A later valid event went through: the refused ones had time to do the same.
  const next = event("after-forged");
  await post(next);
  await vi.waitFor(() => expect(confirmations(next.key)).toHaveLength(1), wait);
  expect(await mailsTo(data.recipient.email)).toEqual([]);
  expect(confirmations(data.key)).toEqual([]);
});

test("an event received twice is sent once", async () => {
  const data = event("twice");
  await post(data);
  await vi.waitFor(() => expect(confirmations(data.key)).toHaveLength(1), wait);
  expect(await post(data)).toBe(202);
  const next = event("after-twice");
  await post(next);
  await vi.waitFor(() => expect(confirmations(next.key)).toHaveLength(1), wait);
  expect(await mailsTo(data.recipient.email)).toHaveLength(1);
});

test("@E5.3-2 a message that cannot be sent is reported to Convex and to the admin", async () => {
  const data = event("broken", "");
  const before = (await mailsTo("ops@lendloop.example")).length;
  expect(await post(data)).toBe(202);
  await vi.waitFor(
    () =>
      expect(confirmations(data.key)).toEqual([
        { signed: true, key: data.key, status: "failed" },
      ]),
    wait,
  );
  await vi.waitFor(async () => {
    const mails = await mailsTo("ops@lendloop.example");
    expect(mails.length).toBe(before + 1);
    expect(mails[0].Subject).toBe("Failed run: LendLoop: loan notification");
    expect(mails[0].Snippet).toContain(data.key);
  }, wait);
});

test("the daily run reminds each borrower and confirms each reminder", async () => {
  reminders = ["late1", "late2"].map((name) => ({
    key: `${run}-${name}:overdue`,
    toolName: "Garden spade",
    endDate: "2026-12-20",
    recipient: { name, email: `${name}-${run}@example.com` },
  }));
  // The command line uses the "Run now" trigger instead of waiting for 8:00.
  await promisify(execFile)("docker", [
    ...["exec", "-e", "N8N_RUNNERS_BROKER_PORT=5690", need("N8N_CONTAINER")],
    ...["n8n", "execute", "--id=lendloopOverdue"],
  ]).catch((error: { stdout: string; stderr: string }) => {
    throw new Error(`n8n execute failed: ${error.stdout} ${error.stderr}`);
  });
  expect(calls.find((call) => call.path === "/n8n/overdue")?.signed).toBe(true);
  for (const name of ["late1", "late2"]) {
    expect(confirmations(`${run}-${name}:overdue`)).toMatchObject([
      { signed: true, status: "sent" },
    ]);
    expect(await mailsTo(`${name}-${run}@example.com`)).toMatchObject([
      { Subject: "Please return the Garden spade" },
    ]);
  }
});
