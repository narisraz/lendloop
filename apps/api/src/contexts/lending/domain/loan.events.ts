import type { DomainEvent } from "../../../shared/domain/domain-event";

/** Who is concerned: enough to tell them, without reading the loan again. */
export interface LoanParties {
  loanId: string;
  lenderId: string;
  borrowerId: string;
}

export abstract class LoanEvent implements DomainEvent {
  abstract readonly name: string;

  constructor(readonly parties: LoanParties) {}
}

export class LoanRequestedEvent extends LoanEvent {
  readonly name = "lending.loan-requested";
}

export class LoanApprovedEvent extends LoanEvent {
  readonly name = "lending.loan-approved";
}

export class LoanDeclinedEvent extends LoanEvent {
  readonly name = "lending.loan-declined";
}

export class LoanCancelledEvent extends LoanEvent {
  readonly name = "lending.loan-cancelled";
}

export class LoanReturnedEvent extends LoanEvent {
  readonly name = "lending.loan-returned";
}
