const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function isDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects days that do not exist, such as 2027-02-30.
  return !Number.isNaN(date.getTime()) && toDay(date.getTime()) === value;
}

export function toDay(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

/** Inclusive UTC days, written YYYY-MM-DD. */
export type Period = { startDate: string; endDate: string };

export function overlaps(a: Period, b: Period): boolean {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

/** A tool that is not back yet stays taken until today, even past its due date. */
export function occupied(loan: Period, today: string): Period {
  const started = loan.startDate <= today;
  return {
    startDate: loan.startDate,
    endDate: started && loan.endDate < today ? today : loan.endDate,
  };
}
