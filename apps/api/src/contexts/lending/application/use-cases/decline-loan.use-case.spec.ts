import { expect, test } from "vitest";
import { refusal } from "../../../../testing/recording-publisher";
import { lea, lendingWorld, tom } from "../../testing/lending-world";
import { DeclineLoanUseCase } from "./decline-loan.use-case";

test("only the owner declines, and only once", async () => {
  const { loans, events, ask, status } = lendingWorld();
  const decline = new DeclineLoanUseCase(loans, events);
  const id = await ask(tom, "2026-12-24", "2026-12-26");
  await expect(decline.execute(tom, id)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  await decline.execute(lea, id);
  expect(await status(id)).toBe("declined");
  await expect(decline.execute(lea, id)).rejects.toMatchObject(
    refusal("CONFLICT"),
  );
  expect(events.names).toEqual([
    "lending.loan-requested",
    "lending.loan-declined",
  ]);
});
