import type { Id } from "../../../../convex/_generated/dataModel";
import type { QueryCtx } from "../../../../convex/_generated/server";
import { PAGE } from "../../../shared/infrastructure/page";
import type { ToolCounts } from "../application/ports/tool-counts";

export interface LenderView {
  _id: Id<"users">;
  name: string;
  trustedLender: boolean;
  toolCount: number;
}

/** What the admin page reads. */
export class ConvexMemberDirectory {
  constructor(
    private readonly db: QueryCtx["db"],
    private readonly tools: ToolCounts,
  ) {}

  /** Everyone with at least one listing or the badge. */
  async lenders(): Promise<LenderView[]> {
    const users = await this.db.query("users").order("desc").take(PAGE);
    const lenders = await Promise.all(
      users.map(async ({ _id, name, trustedLender }) => ({
        _id,
        name,
        trustedLender,
        toolCount: await this.tools.ofOwner(_id),
      })),
    );
    return lenders.filter((l) => l.toolCount > 0 || l.trustedLender);
  }
}
