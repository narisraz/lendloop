export type LoanStatus =
  "pending" | "approved" | "declined" | "cancelled" | "returned";

/** Enough to know which actions a loan allows: the screens use it too. */
export interface LoanState {
  status: LoanStatus;
  startDate: string;
  endDate: string;
}

export const isOverdue = (loan: LoanState, today: string): boolean =>
  loan.status === "approved" && loan.endDate < today;

export const isOut = (loan: LoanState, today: string): boolean =>
  loan.status === "approved" && loan.startDate <= today;

export const isCancellable = (loan: LoanState, today: string): boolean =>
  loan.status === "pending" ||
  (loan.status === "approved" && !isOut(loan, today));
