import type { DomainEvent } from "../../../../shared/domain/domain-event";
import {
  LoanApprovedEvent,
  LoanCancelledEvent,
  LoanDeclinedEvent,
  LoanEvent,
  LoanRequestedEvent,
  LoanReturnedEvent,
} from "../../../lending";
import {
  Notification,
  type NotificationType,
} from "../../domain/notification.entity";
import type { NotificationRepository } from "../../domain/notification.repository";
import type { DeliveryQueue } from "../ports/delivery-queue";

function typeOf(event: LoanEvent): NotificationType | null {
  if (event instanceof LoanRequestedEvent) return "requested";
  if (event instanceof LoanApprovedEvent) return "approved";
  if (event instanceof LoanDeclinedEvent) return "declined";
  if (event instanceof LoanCancelledEvent) return "cancelled";
  if (event instanceof LoanReturnedEvent) return "returned";
  return null;
}

/**
 * An outbox: the message is saved in the same transaction as the change it
 * announces, then sent. An outage of n8n cannot lose it.
 */
export class LoanEventsHandler {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly queue: DeliveryQueue,
  ) {}

  async handle(event: DomainEvent): Promise<void> {
    if (!(event instanceof LoanEvent)) return;
    const type = typeOf(event);
    if (!type) return;
    const id = await this.notifications.add(
      Notification.about(type, event.parties),
    );
    await this.queue.enqueue(id, 0);
  }
}
