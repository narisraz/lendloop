import { expect, test } from "vitest";
import { refusal } from "../../../../testing/recording-publisher";
import {
  lea,
  lendingWorld,
  max,
  TODAY,
  tom,
} from "../../testing/lending-world";

test("a request waits for an answer and is announced", async () => {
  const { ask, status, events } = lendingWorld();
  expect(await status(await ask(tom, TODAY, "2026-12-24"))).toBe("pending");
  expect(events.names).toEqual(["lending.loan-requested"]);
});

test("a refused request is neither saved nor announced", async () => {
  const { ask, loans, events } = lendingWorld();
  await expect(ask(lea, TODAY, TODAY)).rejects.toMatchObject(
    refusal("INVALID"),
  );
  await expect(ask(tom, "2026-12-21", TODAY)).rejects.toMatchObject(
    refusal("INVALID"),
  );
  expect(await loans.ofTool("drill", "pending")).toEqual([]);
  expect(events.published).toEqual([]);
});

test("the same person cannot ask twice, someone else can", async () => {
  const { ask } = lendingWorld();
  await ask(tom, "2026-12-24", "2026-12-26");
  await expect(ask(tom, "2026-12-26", "2026-12-27")).rejects.toMatchObject(
    refusal("CONFLICT"),
  );
  await ask(max, "2026-12-26", "2026-12-27");
});
