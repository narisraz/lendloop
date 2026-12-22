import type { CatalogFacade } from "../../../catalog";
import type { LendingFacade } from "../../../lending";
import type { MemberContact, MembersFacade } from "../../../members";
import type { NotificationType } from "../../domain/notification.entity";
import type { NotificationRepository } from "../../domain/notification.repository";

/** Only what the message needs: no ids, no address of the other person. */
export interface Message {
  key: string;
  type: NotificationType;
  toolName: string;
  startDate: string;
  endDate: string;
  recipient: MemberContact;
}

export class ComposeMessageUseCase {
  constructor(
    private readonly notifications: Pick<NotificationRepository, "findById">,
    private readonly lending: LendingFacade,
    private readonly catalog: CatalogFacade,
    private readonly members: MembersFacade,
  ) {}

  /** Null when there is nothing left to send. */
  async execute(id: string): Promise<Message | null> {
    const notification = await this.notifications.findById(id);
    if (!notification || notification.status !== "pending") return null;
    const loan = await this.lending.loan(notification.loanId);
    const recipient = await this.members.contact(notification.recipientId);
    const tool = loan && (await this.catalog.card(loan.toolId));
    if (!loan || !recipient || !tool) return null;
    return {
      key: notification.key,
      type: notification.type,
      toolName: tool.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
      recipient,
    };
  }
}
