import type { NewNotification, Notification } from "./notification.entity";

export interface NotificationRepository {
  findById(id: string): Promise<Notification | null>;
  findByKey(key: string): Promise<Notification | null>;
  add(notification: NewNotification): Promise<string>;
  save(notification: Notification): Promise<void>;
}
