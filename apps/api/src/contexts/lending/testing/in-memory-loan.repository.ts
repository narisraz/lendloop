import type { LoanStatus } from "../domain/loan-state";
import { Loan, type NewLoan } from "../domain/loan.entity";
import type { LoanRepository } from "../domain/loan.repository";

export class InMemoryLoanRepository implements LoanRepository {
  private readonly loans = new Map<string, Loan>();

  async findById(id: string) {
    return this.loans.get(id) ?? null;
  }

  async ofTool(toolId: string, status: LoanStatus) {
    return [...this.loans.values()].filter(
      (loan) => loan.toolId === toolId && loan.status === status,
    );
  }

  async findOverdue(today: string) {
    return [...this.loans.values()].filter(
      (loan) => loan.status === "approved" && loan.period.endDate < today,
    );
  }

  async add(terms: NewLoan) {
    const loan = new Loan(`loan${this.loans.size + 1}`, terms);
    await this.save(loan);
    return loan;
  }

  async save(loan: Loan) {
    this.loans.set(loan.id, loan);
  }
}
