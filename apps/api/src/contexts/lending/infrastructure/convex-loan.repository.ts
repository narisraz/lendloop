import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type {
  MutationCtx,
  QueryCtx,
} from "../../../../convex/_generated/server";
import { PAGE } from "../../../shared/infrastructure/page";
import type { LoanStatus } from "../domain/loan-state";
import { Loan, type NewLoan } from "../domain/loan.entity";
import type { LoanRepository } from "../domain/loan.repository";
import { Period } from "../domain/period.vo";

const toLoan = (doc: Doc<"loans">) =>
  new Loan(
    doc._id,
    {
      toolId: doc.toolId,
      lenderId: doc.lenderId,
      borrowerId: doc.borrowerId,
      period: Period.of(doc.startDate, doc.endDate),
    },
    doc.status,
  );

export class ConvexLoanReader {
  constructor(private readonly db: QueryCtx["db"]) {}

  async findById(id: string): Promise<Loan | null> {
    const doc = await this.db.get("loans", id as Id<"loans">);
    return doc && toLoan(doc);
  }

  async ofTool(toolId: string, status: LoanStatus): Promise<Loan[]> {
    const docs = await this.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", toolId as Id<"tools">).eq("status", status),
      )
      .collect();
    return docs.map(toLoan);
  }

  async findOverdue(today: string): Promise<Loan[]> {
    const docs = await this.db
      .query("loans")
      .withIndex("by_status_and_end", (q) =>
        q.eq("status", "approved").lt("endDate", today),
      )
      .take(PAGE);
    return docs.map(toLoan);
  }
}

/**
 * One mutation is one serializable transaction. That is what keeps a tool from
 * being lent twice when two requests are approved at the same moment: another
 * adapter has to give the same guarantee.
 */
export class ConvexLoanRepository
  extends ConvexLoanReader
  implements LoanRepository
{
  constructor(private readonly writer: MutationCtx["db"]) {
    super(writer);
  }

  async add(loan: NewLoan): Promise<Loan> {
    const id = await this.writer.insert("loans", {
      toolId: loan.toolId as Id<"tools">,
      lenderId: loan.lenderId as Id<"users">,
      borrowerId: loan.borrowerId as Id<"users">,
      startDate: loan.period.startDate,
      endDate: loan.period.endDate,
      status: "pending",
    });
    return new Loan(id, loan);
  }

  async save(loan: Loan): Promise<void> {
    await this.writer.patch("loans", loan.id as Id<"loans">, {
      status: loan.status,
    });
  }
}
