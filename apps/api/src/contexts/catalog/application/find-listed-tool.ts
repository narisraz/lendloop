import type { Tool } from "../domain/tool.entity";
import { ToolNotFoundError } from "../domain/tool.errors";
import type { ToolRepository } from "../domain/tool.repository";

export type ToolFinder = Pick<ToolRepository, "findById">;

export async function findListedTool(
  tools: ToolFinder,
  id: string,
): Promise<Tool> {
  const tool = await tools.findById(id);
  if (!tool || tool.isRemoved) throw new ToolNotFoundError();
  return tool;
}
