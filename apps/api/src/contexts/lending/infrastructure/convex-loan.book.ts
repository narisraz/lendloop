import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type { QueryCtx } from "../../../../convex/_generated/server";
import { PAGE } from "../../../shared/infrastructure/page";
import type { CatalogFacade, Category } from "../../catalog";
import type { MembersFacade } from "../../members";
import type {
  LoanActivity,
  LoanActivityEntry,
} from "../application/ports/loan-activity";
import type { LoanState } from "../domain/loan-state";

export interface LoanView extends LoanState {
  _id: Id<"loans">;
  toolName: string;
  category: Category;
  lenderName: string;
  lenderTrusted: boolean;
  borrowerName: string;
  activity: LoanActivityEntry[];
}

/** What the screens read about loans, newest first. */
export class ConvexLoanBook {
  constructor(
    private readonly db: QueryCtx["db"],
    private readonly catalog: CatalogFacade,
    private readonly members: MembersFacade,
    private readonly activity: LoanActivity,
  ) {}

  async ofBorrower(id: string): Promise<LoanView[]> {
    return this.views(
      await this.db
        .query("loans")
        .withIndex("by_borrower", (q) => q.eq("borrowerId", id as Id<"users">))
        .order("desc")
        .take(PAGE),
    );
  }

  async ofLender(id: string): Promise<LoanView[]> {
    return this.views(
      await this.db
        .query("loans")
        .withIndex("by_lender", (q) => q.eq("lenderId", id as Id<"users">))
        .order("desc")
        .take(PAGE),
    );
  }

  async all(): Promise<LoanView[]> {
    return this.views(await this.db.query("loans").order("desc").take(PAGE));
  }

  private views(loans: Doc<"loans">[]): Promise<LoanView[]> {
    return Promise.all(
      loans.map(async (loan) => {
        const [tool, lender, borrower, activity] = await Promise.all([
          this.catalog.card(loan.toolId),
          this.members.card(loan.lenderId),
          this.members.card(loan.borrowerId),
          this.activity.ofLoan(loan._id),
        ]);
        return {
          _id: loan._id,
          toolName: tool?.name ?? "Removed tool",
          category: tool?.category ?? "other",
          lenderName: lender.name,
          lenderTrusted: lender.trustedLender,
          borrowerName: borrower.name,
          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
          activity,
        };
      }),
    );
  }
}
