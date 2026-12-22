import { convexTest } from "convex-test";
import { vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob([
  "./**/*.ts",
  "!./**/*.test.ts",
  "!./**/*.testing.ts",
]);

export const TODAY = "2027-01-04";
export const SECRETS = { toN8n: "convex-to-n8n", toConvex: "n8n-to-convex" };

export function setToday(day: string) {
  vi.setSystemTime(new Date(`${day}T09:00:00Z`));
}

/** A fresh backend with two neighbors, an admin, and a stubbed n8n. */
export async function setup() {
  vi.useFakeTimers();
  setToday(TODAY);
  vi.stubEnv("N8N_WEBHOOK_URL", "https://n8n.test/webhook");
  vi.stubEnv("CONVEX_TO_N8N_SECRET", SECRETS.toN8n);
  vi.stubEnv("N8N_TO_CONVEX_SECRET", SECRETS.toConvex);
  const n8n = vi.fn(
    async (url: string, init: RequestInit): Promise<Response> => {
      void url;
      void init;
      return new Response("ok");
    },
  );
  vi.stubGlobal("fetch", n8n);

  const t = convexTest(schema, modules);
  const person = async (name: string) => {
    const as = t.withIdentity({
      subject: name,
      tokenIdentifier: `clerk|${name}`,
      givenName: name,
      email: `${name.toLowerCase()}@example.test`,
    });
    await as.mutation(api.users.store, {});
    return as;
  };
  const lender = await person("Lea");
  const borrower = await person("Tom");
  const other = await person("Maya");
  const admin = await person("Ada");
  await t.mutation(internal.users.setRole, {
    email: "ada@example.test",
    role: "admin",
  });

  const drill = {
    name: "Cordless drill",
    category: "power_tools" as const,
    condition: "good" as const,
    description: "Two batteries.",
  };
  const toolId = await lender.mutation(api.tools.create, drill);
  const ask = (
    startDate: string,
    endDate: string,
    who: typeof borrower = borrower,
  ) => who.mutation(api.loans.request, { toolId, startDate, endDate });
  const lend = async (startDate: string, endDate: string) => {
    const loanId = await ask(startDate, endDate);
    await lender.mutation(api.loans.approve, { loanId });
    return loanId;
  };
  const flush = () => t.finishAllScheduledFunctions(vi.runAllTimers);
  const messages = () =>
    n8n.mock.calls.map(([, init]) => JSON.parse(String(init.body)));

  return {
    t,
    lender,
    borrower,
    other,
    admin,
    drill,
    toolId,
    ask,
    lend,
    flush,
    n8n,
    messages,
  };
}

export function teardown() {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}

export const code = (value: string) => ({ data: { code: value } });
