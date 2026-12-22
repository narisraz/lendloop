import type { Id } from "../../../../convex/_generated/dataModel";
import type {
  MutationCtx,
  QueryCtx,
} from "../../../../convex/_generated/server";
import { Tool, type NewTool } from "../domain/tool.entity";
import type { ToolRepository } from "../domain/tool.repository";

// Ids are plain strings in the domain. Every id that reaches these casts was
// checked by a `v.id()` validator, or read from the database.
export class ConvexToolReader {
  constructor(private readonly db: QueryCtx["db"]) {}

  async findById(id: string): Promise<Tool | null> {
    const doc = await this.db.get("tools", id as Id<"tools">);
    if (!doc) return null;
    const { ownerId, removed, name, category, condition, description } = doc;
    const details = { name, category, condition, description };
    return new Tool(id, ownerId, details, removed);
  }
}

export class ConvexToolRepository
  extends ConvexToolReader
  implements ToolRepository
{
  constructor(private readonly writer: MutationCtx["db"]) {
    super(writer);
  }

  async add({ ownerId, details }: NewTool): Promise<string> {
    return this.writer.insert("tools", {
      ...details,
      ownerId: ownerId as Id<"users">,
      removed: false,
    });
  }

  async save(tool: Tool): Promise<void> {
    await this.writer.patch("tools", tool.id as Id<"tools">, {
      ...tool.details,
      removed: tool.isRemoved,
    });
  }
}
