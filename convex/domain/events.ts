import type { Loan } from "./loan";

export type LoanEventType =
  "requested" | "approved" | "declined" | "cancelled" | "returned" | "overdue";

/** What the borrower does is news for the lender, and the other way round. */
export const isForLender = (type: LoanEventType): boolean =>
  type === "requested" || type === "cancelled";

export const recipientOf = (loan: Loan, type: LoanEventType): string =>
  isForLender(type) ? loan.lenderId : loan.borrowerId;
