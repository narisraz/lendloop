import { describe, expect, test } from "vitest";
import { Period } from "./period.vo";

describe("period", () => {
  test("both ends of a loan count as lent @E2.3-6", () => {
    const loan = Period.of("2027-01-05", "2027-01-08");
    expect(loan.overlaps(Period.of("2027-01-08", "2027-01-09"))).toBe(true);
    expect(loan.overlaps(Period.of("2027-01-01", "2027-01-05"))).toBe(true);
    expect(loan.overlaps(Period.of("2027-01-09", "2027-01-10"))).toBe(false);
  });

  test("a late loan runs until today, a future one keeps its dates @E2.4-3", () => {
    const late = Period.of("2027-01-01", "2027-01-02");
    expect(late.heldUntilBack("2027-01-04").endDate).toBe("2027-01-04");
    const future = Period.of("2027-01-10", "2027-01-12");
    expect(future.heldUntilBack("2027-01-04")).toEqual(future);
  });
});
