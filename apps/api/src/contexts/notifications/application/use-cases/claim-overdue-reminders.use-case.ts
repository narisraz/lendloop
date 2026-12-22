import type { Clock } from "../../../../shared/domain/clock";
import type { CatalogFacade } from "../../../catalog";
import type { LendingFacade } from "../../../lending";
import type { MemberContact, MembersFacade } from "../../../members";
import { Notification } from "../../domain/notification.entity";
import type { NotificationRepository } from "../../domain/notification.repository";

export interface Reminder {
  key: string;
  toolName: string;
  endDate: string;
  recipient: MemberContact;
}

/**
 * Opens today's reminder for each overdue loan and returns those not sent yet.
 * Running it again the same day creates nothing new.
 */
export class ClaimOverdueRemindersUseCase {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly lending: LendingFacade,
    private readonly catalog: CatalogFacade,
    private readonly members: MembersFacade,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<Reminder[]> {
    const today = this.clock.today();
    const reminders: Reminder[] = [];
    for (const loan of await this.lending.overdueLoans()) {
      const reminder = Notification.overdue(
        { ...loan, loanId: loan.id },
        today,
      );
      const existing = await this.notifications.findByKey(reminder.key);
      if (existing?.status === "sent") continue;
      const recipient = await this.members.contact(reminder.recipientId);
      const tool = await this.catalog.card(loan.toolId);
      if (!recipient || !tool) continue;
      if (!existing) await this.notifications.add(reminder);
      reminders.push({
        key: reminder.key,
        toolName: tool.name,
        endDate: loan.endDate,
        recipient,
      });
    }
    return reminders;
  }
}
