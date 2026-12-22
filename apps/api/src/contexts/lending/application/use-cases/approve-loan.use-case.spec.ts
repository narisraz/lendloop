import { expect, test } from "vitest";
import { refusal } from "../../../../testing/recording-publisher";
import { lea, lendingWorld, max, tom } from "../../testing/lending-world";

test("approving a request declines the ones it makes impossible", async () => {
  const { ask, approve, status, events } = lendingWorld();
  const first = await ask(tom, "2026-12-24", "2026-12-26");
  const overlapping = await ask(max, "2026-12-26", "2026-12-28");
  const later = await ask(max, "2027-01-04", "2027-01-05");
  await approve.execute(lea, first);
  expect(await status(first)).toBe("approved");
  expect(await status(overlapping)).toBe("declined");
  expect(await status(later)).toBe("pending");
  expect(events.published.slice(3)).toMatchObject([
    { name: "lending.loan-approved", parties: { loanId: first } },
    { name: "lending.loan-declined", parties: { loanId: overlapping } },
  ]);
});

test("nobody but the owner approves", async () => {
  const { ask, approve, status, events } = lendingWorld();
  const id = await ask(tom, "2026-12-24", "2026-12-26");
  await expect(approve.execute(tom, id)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  expect(await status(id)).toBe("pending");
  expect(events.published).toHaveLength(1);
});
