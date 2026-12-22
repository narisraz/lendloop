import { isDay } from "../../../shared/domain/day";
import { InvalidDateError, PeriodReversedError } from "./loan.errors";

/** The days of a loan, both ends included. */
export class Period {
  private constructor(
    readonly startDate: string,
    readonly endDate: string,
  ) {}

  static of(startDate: string, endDate: string): Period {
    if (!isDay(startDate) || !isDay(endDate)) throw new InvalidDateError();
    if (endDate < startDate) throw new PeriodReversedError();
    return new Period(startDate, endDate);
  }

  overlaps(other: Period): boolean {
    return this.startDate <= other.endDate && other.startDate <= this.endDate;
  }

  includes(day: string): boolean {
    return this.startDate <= day && day <= this.endDate;
  }

  /** A tool that is not back yet stays taken until today, even when late. */
  heldUntilBack(today: string): Period {
    const late = this.endDate < today;
    return late ? new Period(this.startDate, today) : this;
  }
}
