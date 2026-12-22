import type { Category } from "../domain/tool.entity";
import { findListedTool, type ToolFinder } from "./find-listed-tool";

export interface ToolCard {
  name: string;
  category: Category;
}

/** What the other contexts may ask about a tool. */
export class CatalogFacade {
  constructor(private readonly tools: ToolFinder) {}

  /** Refuses a tool that is no longer on the board. */
  async listedTool(id: string): Promise<{ id: string; ownerId: string }> {
    const { ownerId } = await findListedTool(this.tools, id);
    return { id, ownerId };
  }

  /** Removed tools included. */
  async card(id: string): Promise<ToolCard | null> {
    const tool = await this.tools.findById(id);
    return tool && { name: tool.details.name, category: tool.details.category };
  }
}
