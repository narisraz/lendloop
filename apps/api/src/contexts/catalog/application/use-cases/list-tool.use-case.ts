import type { Actor } from "../../../../shared/domain/actor";
import { Tool, type ToolDetails } from "../../domain/tool.entity";
import type { ToolRepository } from "../../domain/tool.repository";

export class ListToolUseCase {
  constructor(private readonly tools: ToolRepository) {}

  async execute(actor: Actor, details: ToolDetails): Promise<string> {
    return this.tools.add(Tool.list(actor, details));
  }
}
