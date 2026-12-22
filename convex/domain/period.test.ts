import { describe, expect, test } from "vitest";
import { isDay, occupied, overlaps } from "./period";

const period = (startDate: string, endDate: string) => ({ startDate, endDate });

describe("dates", () => {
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

  test("both ends of a loan count as lent @E2.3-6", () => {
    const loan = period("2027-01-05", "2027-01-08");
    expect(overlaps(loan, period("2027-01-08", "2027-01-09"))).toBe(true);
    expect(overlaps(loan, period("2027-01-01", "2027-01-05"))).toBe(true);
    expect(overlaps(loan, period("2027-01-09", "2027-01-10"))).toBe(false);
  });

  test("a late loan runs until today, a future one keeps its dates @E2.4-3", () => {
    const late = period("2027-01-01", "2027-01-02");
    expect(occupied(late, "2027-01-04").endDate).toBe("2027-01-04");
    const future = period("2027-01-10", "2027-01-12");
    expect(occupied(future, "2027-01-04")).toEqual(future);
  });
});
