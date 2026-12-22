import type { DomainEventPublisher } from "../../../../shared/application/ports/domain-event-publisher";
import type { Actor } from "../../../../shared/domain/actor";
import type { Clock } from "../../../../shared/domain/clock";
import type { CatalogFacade } from "../../../catalog";
import { Loan } from "../../domain/loan.entity";
import { LoanRequestedEvent } from "../../domain/loan.events";
import type { LoanRepository } from "../../domain/loan.repository";
import { Period } from "../../domain/period.vo";

export class RequestLoanUseCase {
  constructor(
    private readonly loans: LoanRepository,
    private readonly catalog: Pick<CatalogFacade, "listedTool">,
    private readonly clock: Clock,
    private readonly events: DomainEventPublisher,
  ) {}

  async execute(
    borrower: Actor,
    input: { toolId: string; startDate: string; endDate: string },
  ): Promise<string> {
    const tool = await this.catalog.listedTool(input.toolId);
    const loan = await this.loans.add(
      Loan.request({
        tool,
        borrower,
        period: Period.of(input.startDate, input.endDate),
        approved: await this.loans.ofTool(tool.id, "approved"),
        pending: await this.loans.ofTool(tool.id, "pending"),
        today: this.clock.today(),
      }),
    );
    // Not recorded by the loan: it only gets its id once added.
    await this.events.publishAll([new LoanRequestedEvent(loan.parties)]);
    return loan.id;
  }
}
