import { expect, test } from "vitest";
import { isDay } from "./day";

test("a day must exist @E3.2-2", () => {
  expect(isDay("2028-02-29")).toBe(true);
  for (const bad of [
    "2027-02-29",
    "2027-13-01",
    "2027-1-4",
    "",
    "2027-01-04T00:00",
  ]) {
    expect(isDay(bad), bad).toBe(false);
  }
});
