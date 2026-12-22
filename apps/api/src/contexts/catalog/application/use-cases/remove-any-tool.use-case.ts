import type { DomainEventPublisher } from "../../../../shared/application/ports/domain-event-publisher";
import { assertAdmin, type Actor } from "../../../../shared/domain/actor";
import type { ToolRepository } from "../../domain/tool.repository";
import { findListedTool } from "../find-listed-tool";

export class RemoveAnyToolUseCase {
  constructor(
    private readonly tools: ToolRepository,
    private readonly events: DomainEventPublisher,
  ) {}

  async execute(actor: Actor, id: string): Promise<void> {
    // Before the search: others must not learn which tools exist.
    assertAdmin(actor);
    const tool = await findListedTool(this.tools, id);
    tool.removeByAdmin(actor);
    await this.tools.save(tool);
    await this.events.publishAll(tool.pullEvents());
  }
}
