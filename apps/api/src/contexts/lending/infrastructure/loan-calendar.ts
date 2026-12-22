import type { ToolLoans } from "../../catalog";
import type { LoanRepository } from "../domain/loan.repository";

/** Answers `catalog`, which does not know the loans. */
export class LoanCalendar implements ToolLoans {
  constructor(private readonly loans: Pick<LoanRepository, "ofTool">) {}

  async hasApproved(toolId: string): Promise<boolean> {
    return (await this.loans.ofTool(toolId, "approved")).length > 0;
  }

  async dueBack(toolId: string, day: string): Promise<string | null> {
    const approved = await this.loans.ofTool(toolId, "approved");
    const current = approved.find((loan) =>
      loan.period.heldUntilBack(day).includes(day),
    );
    return current?.period.endDate ?? null;
  }
}
