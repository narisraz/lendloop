import type { DomainEventPublisher } from "../../../../shared/application/ports/domain-event-publisher";
import type { Actor } from "../../../../shared/domain/actor";
import type { Clock } from "../../../../shared/domain/clock";
import type { LoanRepository } from "../../domain/loan.repository";
import { getLoan } from "../get-loan";

export class ApproveLoanUseCase {
  constructor(
    private readonly loans: LoanRepository,
    private readonly clock: Clock,
    private readonly events: DomainEventPublisher,
  ) {}

  /** Also declines the requests that can no longer be approved. */
  async execute(actor: Actor, id: string): Promise<void> {
    const loan = await getLoan(this.loans, id);
    const approved = await this.loans.ofTool(loan.toolId, "approved");
    loan.approve(actor, approved, this.clock.today());
    await this.loans.save(loan);
    await this.events.publishAll(loan.pullEvents());
    for (const other of await this.loans.ofTool(loan.toolId, "pending")) {
      if (!loan.excludes(other)) continue;
      other.declineAutomatically();
      await this.loans.save(other);
      await this.events.publishAll(other.pullEvents());
    }
  }
}
