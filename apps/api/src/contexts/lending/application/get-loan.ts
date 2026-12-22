import type { Loan } from "../domain/loan.entity";
import { LoanNotFoundError } from "../domain/loan.errors";
import type { LoanRepository } from "../domain/loan.repository";

export async function getLoan(
  loans: LoanRepository,
  id: string,
): Promise<Loan> {
  const loan = await loans.findById(id);
  if (!loan) throw new LoanNotFoundError();
  return loan;
}
