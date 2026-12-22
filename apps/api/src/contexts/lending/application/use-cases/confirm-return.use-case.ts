import type { DomainEventPublisher } from "../../../../shared/application/ports/domain-event-publisher";
import type { Actor } from "../../../../shared/domain/actor";
import type { Clock } from "../../../../shared/domain/clock";
import type { LoanRepository } from "../../domain/loan.repository";
import { getLoan } from "../get-loan";

export class ConfirmReturnUseCase {
  constructor(
    private readonly loans: LoanRepository,
    private readonly clock: Clock,
    private readonly events: DomainEventPublisher,
  ) {}

  async execute(actor: Actor, id: string): Promise<void> {
    const loan = await getLoan(this.loans, id);
    loan.confirmReturn(actor, this.clock.today());
    await this.loans.save(loan);
    await this.events.publishAll(loan.pullEvents());
  }
}
