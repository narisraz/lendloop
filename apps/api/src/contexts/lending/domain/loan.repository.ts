import type { LoanStatus } from "./loan-state";
import type { Loan, NewLoan } from "./loan.entity";

export interface LoanRepository {
  findById(id: string): Promise<Loan | null>;
  ofTool(toolId: string, status: LoanStatus): Promise<Loan[]>;
  /** Approved loans that should have ended before `today`. */
  findOverdue(today: string): Promise<Loan[]>;
  add(loan: NewLoan): Promise<Loan>;
  save(loan: Loan): Promise<void>;
}
