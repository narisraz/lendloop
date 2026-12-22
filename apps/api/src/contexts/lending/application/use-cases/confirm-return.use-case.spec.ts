import { expect, test } from "vitest";
import { refusal } from "../../../../testing/recording-publisher";
import {
  lea,
  lendingWorld,
  max,
  TODAY,
  tom,
} from "../../testing/lending-world";
import { ConfirmReturnUseCase } from "./confirm-return.use-case";

test("a returned tool can be borrowed again on the same dates", async () => {
  const { loans, clock, events, ask, approve, status } = lendingWorld();
  const confirmReturn = new ConfirmReturnUseCase(loans, clock, events);
  const id = await ask(tom, TODAY, "2026-12-26");
  await expect(confirmReturn.execute(lea, id)).rejects.toMatchObject(
    refusal("CONFLICT"),
  );
  await approve.execute(lea, id);
  await expect(ask(max, "2026-12-23", "2026-12-24")).rejects.toMatchObject(
    refusal("CONFLICT"),
  );
  await expect(confirmReturn.execute(tom, id)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  await confirmReturn.execute(lea, id);
  expect(await status(id)).toBe("returned");
  await ask(max, "2026-12-23", "2026-12-24");
});
