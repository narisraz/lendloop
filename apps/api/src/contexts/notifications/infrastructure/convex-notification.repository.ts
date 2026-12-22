import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type {
  MutationCtx,
  QueryCtx,
} from "../../../../convex/_generated/server";
import type { LoanActivity, LoanActivityEntry } from "../../lending";
import {
  Notification,
  type NewNotification,
} from "../domain/notification.entity";
import type { NotificationRepository } from "../domain/notification.repository";

const toNotification = (doc: Doc<"notifications">) =>
  new Notification(
    doc._id,
    {
      key: doc.key,
      loanId: doc.loanId,
      recipientId: doc.recipientId,
      type: doc.type,
    },
    doc.status,
    doc.attempts,
  );

export class ConvexNotificationReader {
  constructor(private readonly db: QueryCtx["db"]) {}

  async findById(id: string): Promise<Notification | null> {
    const doc = await this.db.get("notifications", id as Id<"notifications">);
    return doc && toNotification(doc);
  }

  async findByKey(key: string): Promise<Notification | null> {
    const doc = await this.db
      .query("notifications")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    return doc && toNotification(doc);
  }
}

export class ConvexNotificationRepository
  extends ConvexNotificationReader
  implements NotificationRepository
{
  constructor(private readonly writer: MutationCtx["db"]) {
    super(writer);
  }

  async add(notification: NewNotification): Promise<string> {
    return this.writer.insert("notifications", {
      key: notification.key,
      loanId: notification.loanId as Id<"loans">,
      recipientId: notification.recipientId as Id<"users">,
      type: notification.type,
      status: "pending",
      attempts: 0,
      updatedAt: Date.now(),
    });
  }

  async save({ id, status, attempts }: Notification): Promise<void> {
    await this.writer.patch("notifications", id as Id<"notifications">, {
      status,
      attempts,
      updatedAt: Date.now(),
    });
  }
}

/** Answers `lending`, which does not know the messages. */
export class ConvexLoanActivity implements LoanActivity {
  constructor(private readonly db: QueryCtx["db"]) {}

  async ofLoan(loanId: string): Promise<LoanActivityEntry[]> {
    const latest = await this.db
      .query("notifications")
      .withIndex("by_loan", (q) => q.eq("loanId", loanId as Id<"loans">))
      .order("desc")
      .take(10);
    return latest.map(({ type, status, updatedAt }) => ({
      type,
      status,
      at: updatedAt,
    }));
  }
}
