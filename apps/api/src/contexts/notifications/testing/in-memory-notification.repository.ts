import type { DeliveryQueue } from "../application/ports/delivery-queue";
import {
  Notification,
  type NewNotification,
} from "../domain/notification.entity";
import type { NotificationRepository } from "../domain/notification.repository";

export class InMemoryNotificationRepository implements NotificationRepository {
  readonly all = new Map<string, Notification>();

  async findById(id: string) {
    return this.all.get(id) ?? null;
  }

  async findByKey(key: string) {
    return [...this.all.values()].find((n) => n.key === key) ?? null;
  }

  async add(message: NewNotification) {
    const id = `notification${this.all.size + 1}`;
    this.all.set(id, new Notification(id, message, "pending", 0));
    return id;
  }

  async save(notification: Notification) {
    this.all.set(notification.id, notification);
  }
}

export class InMemoryDeliveryQueue implements DeliveryQueue {
  readonly delays: number[] = [];

  async enqueue(_id: string, delayMinutes: number) {
    this.delays.push(delayMinutes);
  }
}
