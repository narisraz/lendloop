import type { DomainEventPublisher } from "../../../../shared/application/ports/domain-event-publisher";
import type { Actor } from "../../../../shared/domain/actor";
import type { ToolRepository } from "../../domain/tool.repository";
import { findListedTool } from "../find-listed-tool";
import type { ToolLoans } from "../ports/tool-loans";

export class RemoveOwnToolUseCase {
  constructor(
    private readonly tools: ToolRepository,
    private readonly loans: Pick<ToolLoans, "hasApproved">,
    private readonly events: DomainEventPublisher,
  ) {}

  async execute(actor: Actor, id: string): Promise<void> {
    const tool = await findListedTool(this.tools, id);
    tool.removeByOwner(actor, await this.loans.hasApproved(id));
    await this.tools.save(tool);
    await this.events.publishAll(tool.pullEvents());
  }
}
