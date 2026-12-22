import { expect, test } from "vitest";
import { ToolRemovedEvent } from "../../../catalog";
import { lea, lendingWorld, max, tom } from "../../testing/lending-world";
import { ToolRemovedHandler } from "./tool-removed.handler";

test("removing a tool declines its open requests, not its loans", async () => {
  const { loans, events, ask, approve, status } = lendingWorld();
  const agreed = await ask(tom, "2026-12-24", "2026-12-26");
  await approve.execute(lea, agreed);
  const open = await ask(max, "2027-01-04", "2027-01-05");
  const handler = new ToolRemovedHandler(loans, events);
  await handler.handle(new ToolRemovedEvent("drill"));
  expect(await status(agreed)).toBe("approved");
  expect(await status(open)).toBe("declined");
  expect(events.names.at(-1)).toBe("lending.loan-declined");
});
