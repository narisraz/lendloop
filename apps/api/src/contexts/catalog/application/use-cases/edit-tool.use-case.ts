import type { Actor } from "../../../../shared/domain/actor";
import type { ToolDetails } from "../../domain/tool.entity";
import type { ToolRepository } from "../../domain/tool.repository";
import { findListedTool } from "../find-listed-tool";

export class EditToolUseCase {
  constructor(private readonly tools: ToolRepository) {}

  async execute(actor: Actor, id: string, details: ToolDetails): Promise<void> {
    const tool = await findListedTool(this.tools, id);
    tool.edit(actor, details);
    await this.tools.save(tool);
  }
}
