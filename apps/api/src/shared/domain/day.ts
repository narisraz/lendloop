const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Days are UTC and written YYYY-MM-DD, so they compare as text. */
export function toDay(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function isDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects days that do not exist, such as 2027-02-30.
  return !Number.isNaN(date.getTime()) && toDay(date.getTime()) === value;
}
