import { expect, test } from "vitest";
import type { ToolDetails } from "../domain/tool";
import {
  approveLoan,
  cancelLoan,
  declineLoan,
  requestLoan,
  returnTool,
} from "./loans";
import { memoryPorts } from "./memory.testing";
import {
  listTool,
  removeAnyTool,
  removeOwnTool,
  setTrustedLender,
} from "./tools";

const TODAY = "2026-12-22";
const lea = { id: "lea", isAdmin: false };
const tom = { id: "tom", isAdmin: false };
const max = { id: "max", isAdmin: false };
const ada = { id: "ada", isAdmin: true };
const drill: ToolDetails = {
  name: " Cordless drill ",
  category: "power_tools",
  condition: "good",
  description: "",
};

async function board() {
  const world = memoryPorts(TODAY);
  const toolId = await listTool(world.ports, lea, drill);
  const ask = (who: typeof tom, startDate: string, endDate: string) =>
    requestLoan(world.ports, who, { toolId, startDate, endDate });
  const status = (id: string) => world.loans.get(id)?.status;
  return { ...world, toolId, ask, status };
}

test("approving a request declines the ones it makes impossible", async () => {
  const { ports, ask, status, published } = await board();
  const first = await ask(tom, "2026-12-24", "2026-12-26");
  const overlapping = await ask(max, "2026-12-26", "2026-12-28");
  const later = await ask(max, "2027-01-04", "2027-01-05");
  await approveLoan(ports, lea, first);
  expect([first, overlapping, later].map(status)).toEqual([
    "approved",
    "declined",
    "pending",
  ]);
  expect(published.slice(3)).toEqual([
    { type: "approved", loanId: first },
    { type: "declined", loanId: overlapping },
  ]);
});

test("a refused action changes nothing and announces nothing", async () => {
  const { ports, ask, status, published } = await board();
  const id = await ask(tom, "2026-12-24", "2026-12-26");
  for (const answer of [approveLoan, declineLoan]) {
    await expect(answer(ports, tom, id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  }
  await expect(cancelLoan(ports, lea, id)).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  await expect(returnTool(ports, lea, id)).rejects.toMatchObject({
    code: "CONFLICT",
  });
  expect(status(id)).toBe("pending");
  expect(published).toHaveLength(1);
});

test("a returned tool can be borrowed again on the same dates", async () => {
  const { ports, ask, status } = await board();
  const id = await ask(tom, TODAY, "2026-12-26");
  await approveLoan(ports, lea, id);
  await expect(ask(max, "2026-12-23", "2026-12-24")).rejects.toMatchObject({
    code: "CONFLICT",
  });
  await returnTool(ports, lea, id);
  expect(status(id)).toBe("returned");
  await ask(max, "2026-12-23", "2026-12-24");
});

test("taking a tool down declines its open requests", async () => {
  const { ports, ask, status, toolId, tools } = await board();
  const id = await ask(tom, "2026-12-24", "2026-12-26");
  await expect(removeAnyTool(ports, lea, toolId)).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  await removeOwnTool(ports, lea, toolId);
  expect(tools.get(toolId)?.removed).toBe(true);
  expect(status(id)).toBe("declined");
});

test("only an admin can vouch for a lender", async () => {
  const { ports, trusted } = await board();
  trusted.set("lea", false);
  await expect(setTrustedLender(ports, lea, "lea", true)).rejects.toMatchObject(
    { code: "FORBIDDEN" },
  );
  expect(trusted.get("lea")).toBe(false);
  await setTrustedLender(ports, ada, "lea", true);
  expect(trusted.get("lea")).toBe(true);
});
