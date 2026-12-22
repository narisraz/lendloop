import type { Actor } from "../../../shared/domain/actor";
import { AggregateRoot } from "../../../shared/domain/aggregate-root";
import {
  isCancellable,
  isOut,
  type LoanState,
  type LoanStatus,
} from "./loan-state";
import {
  AlreadyAnsweredError,
  AlreadyAskedError,
  DatesOverError,
  DatesTakenError,
  NotCancellableError,
  NotOnLoanError,
  OnlyBorrowerCancelsError,
  OnlyOwnerAnswersError,
  OnlyOwnerConfirmsReturnError,
  OwnToolError,
  StartInThePastError,
} from "./loan.errors";
import {
  LoanApprovedEvent,
  LoanCancelledEvent,
  LoanDeclinedEvent,
  LoanReturnedEvent,
} from "./loan.events";
import type { Period } from "./period.vo";

export interface NewLoan {
  toolId: string;
  lenderId: string;
  borrowerId: string;
  period: Period;
}

/** A request and the loan it becomes. */
export class Loan extends AggregateRoot {
  constructor(
    readonly id: string,
    private readonly terms: NewLoan,
    private _status: LoanStatus = "pending",
  ) {
    super();
  }

  /** `approved` and `pending` are the other loans of the same tool. */
  static request(input: {
    tool: { id: string; ownerId: string };
    borrower: Actor;
    period: Period;
    approved: Loan[];
    pending: Loan[];
    today: string;
  }): NewLoan {
    const { tool, borrower, period, today } = input;
    if (period.startDate < today) throw new StartInThePastError();
    if (tool.ownerId === borrower.id) throw new OwnToolError();
    if (input.approved.some((loan) => loan.holds(period, today))) {
      throw new DatesTakenError();
    }
    const asked = input.pending.some(
      (loan) => loan.borrowerId === borrower.id && loan.period.overlaps(period),
    );
    if (asked) throw new AlreadyAskedError();
    return {
      toolId: tool.id,
      lenderId: tool.ownerId,
      borrowerId: borrower.id,
      period,
    };
  }

  get toolId(): string {
    return this.terms.toolId;
  }

  get lenderId(): string {
    return this.terms.lenderId;
  }

  get borrowerId(): string {
    return this.terms.borrowerId;
  }

  get period(): Period {
    return this.terms.period;
  }

  get status(): LoanStatus {
    return this._status;
  }

  get parties() {
    const { lenderId, borrowerId } = this.terms;
    return { loanId: this.id, lenderId, borrowerId };
  }

  /** Whether this approved loan keeps the tool away during `period`. */
  holds(period: Period, today: string): boolean {
    return this.period.heldUntilBack(today).overlaps(period);
  }

  approve(actor: Actor, approved: Loan[], today: string): void {
    this.assertCanBeAnsweredBy(actor);
    if (this.period.endDate < today) throw new DatesOverError();
    if (approved.some((loan) => loan.holds(this.period, today))) {
      throw new DatesTakenError();
    }
    this._status = "approved";
    this.record(new LoanApprovedEvent(this.parties));
  }

  /** Whether approving this loan makes `other` impossible. */
  excludes(other: Loan): boolean {
    return other.id !== this.id && other.period.overlaps(this.period);
  }

  decline(actor: Actor): void {
    this.assertCanBeAnsweredBy(actor);
    this.declineAutomatically();
  }

  /** The dates went to someone else, or the tool left the board. */
  declineAutomatically(): void {
    this._status = "declined";
    this.record(new LoanDeclinedEvent(this.parties));
  }

  cancel(actor: Actor, today: string): void {
    if (actor.id !== this.borrowerId) throw new OnlyBorrowerCancelsError();
    if (!isCancellable(this.state, today)) throw new NotCancellableError();
    this._status = "cancelled";
    this.record(new LoanCancelledEvent(this.parties));
  }

  confirmReturn(actor: Actor, today: string): void {
    if (actor.id !== this.lenderId) throw new OnlyOwnerConfirmsReturnError();
    if (!isOut(this.state, today)) throw new NotOnLoanError();
    this._status = "returned";
    this.record(new LoanReturnedEvent(this.parties));
  }

  private get state(): LoanState {
    const { startDate, endDate } = this.period;
    return { status: this.status, startDate, endDate };
  }

  private assertCanBeAnsweredBy(actor: Actor): void {
    if (actor.id !== this.lenderId) throw new OnlyOwnerAnswersError();
    if (this.status !== "pending") throw new AlreadyAnsweredError();
  }
}
