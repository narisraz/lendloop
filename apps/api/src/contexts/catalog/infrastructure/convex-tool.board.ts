import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type { QueryCtx } from "../../../../convex/_generated/server";
import { PAGE } from "../../../shared/infrastructure/page";
import type { MembersFacade, ToolCounts } from "../../members";
import type { ToolLoans } from "../application/ports/tool-loans";
import type { Category, Condition } from "../domain/tool.entity";

export interface BoardTool {
  _id: Id<"tools">;
  name: string;
  category: Category;
  condition: Condition;
  description: string;
  ownerName: string;
  trustedLender: boolean;
  mine: boolean;
  dueBack: string | null;
}

/** What the screens read about tools. */
export class ConvexToolBoard {
  constructor(
    private readonly db: QueryCtx["db"],
    private readonly members: MembersFacade,
    private readonly loans: ToolLoans,
  ) {}

  /** For visitors: a name and a category, nothing else. */
  async publicTools(): Promise<Pick<BoardTool, "name" | "category">[]> {
    const tools = await this.listed();
    return tools.map(({ name, category }) => ({ name, category }));
  }

  async tools(
    readerId: string,
    day: string,
    category?: Category,
  ): Promise<BoardTool[]> {
    const tools = await this.listed(category);
    return Promise.all(
      tools.map(async (tool) => {
        const owner = await this.members.card(tool.ownerId);
        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          ownerName: owner.name,
          trustedLender: owner.trustedLender,
          mine: tool.ownerId === readerId,
          dueBack: await this.loans.dueBack(tool._id, day),
        };
      }),
    );
  }

  ofOwner(ownerId: string): Promise<Doc<"tools">[]> {
    return ownedTools(this.db, ownerId);
  }

  private listed(category?: Category): Promise<Doc<"tools">[]> {
    const tools = this.db.query("tools");
    const wanted = category
      ? tools.withIndex("by_removed_and_category", (q) =>
          q.eq("removed", false).eq("category", category),
        )
      : tools.withIndex("by_removed", (q) => q.eq("removed", false));
    return wanted.order("desc").take(PAGE);
  }
}

/** Answers `members`, which does not know the tools. */
export class ConvexToolCounts implements ToolCounts {
  constructor(private readonly db: QueryCtx["db"]) {}

  async ofOwner(memberId: string): Promise<number> {
    return (await ownedTools(this.db, memberId)).length;
  }
}

function ownedTools(db: QueryCtx["db"], ownerId: string) {
  return db
    .query("tools")
    .withIndex("by_owner_and_removed", (q) =>
      q.eq("ownerId", ownerId as Id<"users">).eq("removed", false),
    )
    .order("desc")
    .take(PAGE);
}
