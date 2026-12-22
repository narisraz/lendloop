import type { Clock } from "../../../shared/domain/clock";
import type { Loan } from "../domain/loan.entity";
import type { LoanRepository } from "../domain/loan.repository";

export interface LoanSummary {
  id: string;
  toolId: string;
  lenderId: string;
  borrowerId: string;
  startDate: string;
  endDate: string;
}

/** What the other contexts may ask about a loan. */
export class LendingFacade {
  constructor(
    private readonly loans: Pick<LoanRepository, "findById" | "findOverdue">,
    private readonly clock: Clock,
  ) {}

  async loan(id: string): Promise<LoanSummary | null> {
    const loan = await this.loans.findById(id);
    return loan && summary(loan);
  }

  /** The loans that should be back by now. */
  async overdueLoans(): Promise<LoanSummary[]> {
    const loans = await this.loans.findOverdue(this.clock.today());
    return loans.map(summary);
  }
}

const summary = (loan: Loan): LoanSummary => ({
  id: loan.id,
  toolId: loan.toolId,
  lenderId: loan.lenderId,
  borrowerId: loan.borrowerId,
  startDate: loan.period.startDate,
  endDate: loan.period.endDate,
});
