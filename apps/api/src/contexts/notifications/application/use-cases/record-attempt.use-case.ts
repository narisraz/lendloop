import type { NotificationRepository } from "../../domain/notification.repository";
import type { DeliveryQueue } from "../ports/delivery-queue";

export class RecordAttemptUseCase {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly queue: DeliveryQueue,
  ) {}

  async execute(id: string, delivered: boolean): Promise<void> {
    const notification = await this.notifications.findById(id);
    if (!notification || notification.status !== "pending") return;
    const retryIn = notification.recordAttempt(delivered);
    await this.notifications.save(notification);
    if (retryIn !== null) await this.queue.enqueue(id, retryIn);
  }
}
