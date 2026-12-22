import { expect, test } from "vitest";
import { refusal } from "../../../../testing/recording-publisher";
import { lea, lendingWorld, TODAY, tom } from "../../testing/lending-world";
import { CancelLoanUseCase } from "./cancel-loan.use-case";

test("the borrower cancels until the loan starts", async () => {
  const { loans, clock, events, ask, approve, status } = lendingWorld();
  const cancel = new CancelLoanUseCase(loans, clock, events);
  const id = await ask(tom, "2026-12-24", "2026-12-26");
  await expect(cancel.execute(lea, id)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  await approve.execute(lea, id);
  await cancel.execute(tom, id);
  expect(await status(id)).toBe("cancelled");

  const started = await ask(tom, TODAY, TODAY);
  await approve.execute(lea, started);
  await expect(cancel.execute(tom, started)).rejects.toMatchObject(
    refusal("CONFLICT"),
  );
});
