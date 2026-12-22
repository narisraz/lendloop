import type { DomainEventPublisher } from "../../../../shared/application/ports/domain-event-publisher";
import type { DomainEvent } from "../../../../shared/domain/domain-event";
import { ToolRemovedEvent } from "../../../catalog";
import type { LoanRepository } from "../../domain/loan.repository";

/** Nobody can answer the open requests of a tool that left the board. */
export class ToolRemovedHandler {
  constructor(
    private readonly loans: LoanRepository,
    private readonly events: DomainEventPublisher,
  ) {}

  async handle(event: DomainEvent): Promise<void> {
    if (!(event instanceof ToolRemovedEvent)) return;
    for (const loan of await this.loans.ofTool(event.toolId, "pending")) {
      loan.declineAutomatically();
      await this.loans.save(loan);
      await this.events.publishAll(loan.pullEvents());
    }
  }
}
