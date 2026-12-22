import type { NotificationRepository } from "../../domain/notification.repository";

/** n8n tells what became of a message. */
export class ConfirmMessageUseCase {
  constructor(private readonly notifications: NotificationRepository) {}

  /** Returns false when no message has this key. */
  async execute(key: string, status: "sent" | "failed"): Promise<boolean> {
    const notification = await this.notifications.findByKey(key);
    if (!notification) return false;
    if (notification.confirm(status)) {
      await this.notifications.save(notification);
    }
    return true;
  }
}
