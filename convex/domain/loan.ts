import type { Actor } from "./actor";
import { DomainError } from "./errors";
import { isDay, occupied, overlaps, type Period } from "./period";
import type { Tool } from "./tool";

export type LoanStatus =
  "pending" | "approved" | "declined" | "cancelled" | "returned";

/** A request and the loan it becomes. */
export interface Loan extends Period {
  id: string;
  toolId: string;
  lenderId: string;
  borrowerId: string;
  status: LoanStatus;
}
export type NewLoan = Omit<Loan, "id">;

/** What the screens need to know which actions to offer. */
type LoanState = Pick<Loan, "status" | "startDate" | "endDate">;

export const isOverdue = (loan: LoanState, today: string): boolean =>
  loan.status === "approved" && loan.endDate < today;

export const isOut = (loan: LoanState, today: string): boolean =>
  loan.status === "approved" && loan.startDate <= today;

export const isCancellable = (loan: LoanState, today: string): boolean =>
  loan.status === "pending" ||
  (loan.status === "approved" && !isOut(loan, today));

export const isTaken = (
  approved: Loan[],
  period: Period,
  today: string,
): boolean => approved.some((loan) => overlaps(occupied(loan, today), period));

const taken = () =>
  new DomainError("CONFLICT", "This tool is already lent on these dates.");

export function requestLoan(input: {
  tool: Tool;
  borrower: Actor;
  period: Period;
  approved: Loan[];
  pending: Loan[];
  today: string;
}): NewLoan {
  const { tool, borrower, today } = input;
  const { startDate, endDate } = input.period;
  if (!isDay(startDate) || !isDay(endDate)) {
    throw new DomainError("INVALID", "Invalid date.");
  }
  if (startDate < today) {
    throw new DomainError("INVALID", "The start date is in the past.");
  }
  if (endDate < startDate) {
    throw new DomainError(
      "INVALID",
      "The end date must be on or after the start date.",
    );
  }
  if (tool.ownerId === borrower.id) {
    throw new DomainError("INVALID", "You cannot borrow your own tool.");
  }
  const period = { startDate, endDate };
  if (isTaken(input.approved, period, today)) throw taken();
  const asked = input.pending.some(
    (loan) => loan.borrowerId === borrower.id && overlaps(loan, period),
  );
  if (asked) {
    throw new DomainError(
      "CONFLICT",
      "You already asked for this tool on these dates.",
    );
  }
  return {
    toolId: tool.id,
    lenderId: tool.ownerId,
    borrowerId: borrower.id,
    ...period,
    status: "pending",
  };
}

function assertCanAnswer(loan: Loan, actor: Actor): void {
  if (loan.lenderId !== actor.id) {
    throw new DomainError(
      "FORBIDDEN",
      "Only the owner of the tool can answer.",
    );
  }
  if (loan.status !== "pending") {
    throw new DomainError("CONFLICT", "This request was already answered.");
  }
}

export function approve(
  loan: Loan,
  actor: Actor,
  approved: Loan[],
  today: string,
): Loan {
  assertCanAnswer(loan, actor);
  if (loan.endDate < today) {
    throw new DomainError("CONFLICT", "These dates are over.");
  }
  if (isTaken(approved, loan, today)) throw taken();
  return { ...loan, status: "approved" };
}

/** The requests that can no longer be approved once `loan` is. */
export const competing = (loan: Loan, pending: Loan[]): Loan[] =>
  pending.filter((other) => other.id !== loan.id && overlaps(other, loan));

export function decline(loan: Loan, actor: Actor): Loan {
  assertCanAnswer(loan, actor);
  return declineAutomatically(loan);
}

/** The dates went to someone else, or the tool left the board. */
export const declineAutomatically = (loan: Loan): Loan => ({
  ...loan,
  status: "declined",
});

export function cancel(loan: Loan, actor: Actor, today: string): Loan {
  if (loan.borrowerId !== actor.id) {
    throw new DomainError("FORBIDDEN", "Only the borrower can cancel.");
  }
  if (!isCancellable(loan, today)) {
    throw new DomainError("CONFLICT", "This loan can no longer be cancelled.");
  }
  return { ...loan, status: "cancelled" };
}

export function markReturned(loan: Loan, actor: Actor, today: string): Loan {
  if (loan.lenderId !== actor.id) {
    throw new DomainError(
      "FORBIDDEN",
      "Only the owner of the tool can confirm its return.",
    );
  }
  if (!isOut(loan, today)) {
    throw new DomainError("CONFLICT", "This tool is not out on loan.");
  }
  return { ...loan, status: "returned" };
}
