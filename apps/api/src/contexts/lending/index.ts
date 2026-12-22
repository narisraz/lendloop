// Public entry point of `lending`: requests, loans and their returns.
// The other contexts and the screens import this file only.
export { ToolRemovedHandler } from "./application/handlers/tool-removed.handler";
export { LendingFacade, type LoanSummary } from "./application/lending.facade";
export type {
  LoanActivity,
  LoanActivityEntry,
} from "./application/ports/loan-activity";
export { ApproveLoanUseCase } from "./application/use-cases/approve-loan.use-case";
export { CancelLoanUseCase } from "./application/use-cases/cancel-loan.use-case";
export { ConfirmReturnUseCase } from "./application/use-cases/confirm-return.use-case";
export { DeclineLoanUseCase } from "./application/use-cases/decline-loan.use-case";
export { RequestLoanUseCase } from "./application/use-cases/request-loan.use-case";
export { isCancellable, isOut, isOverdue } from "./domain/loan-state";
export { InvalidDateError } from "./domain/loan.errors";
export {
  LoanApprovedEvent,
  LoanCancelledEvent,
  LoanDeclinedEvent,
  LoanEvent,
  LoanRequestedEvent,
  LoanReturnedEvent,
} from "./domain/loan.events";
export { ConvexLoanBook } from "./infrastructure/convex-loan.book";
export {
  ConvexLoanReader,
  ConvexLoanRepository,
} from "./infrastructure/convex-loan.repository";
export { LoanCalendar } from "./infrastructure/loan-calendar";
