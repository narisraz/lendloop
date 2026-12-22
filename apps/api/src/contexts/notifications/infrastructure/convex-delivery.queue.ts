import { internal } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import type { MutationCtx } from "../../../../convex/_generated/server";
import type { DeliveryQueue } from "../application/ports/delivery-queue";

export class ConvexDeliveryQueue implements DeliveryQueue {
  constructor(private readonly scheduler: MutationCtx["scheduler"]) {}

  async enqueue(notificationId: string, delayMinutes: number): Promise<void> {
    await this.scheduler.runAfter(
      delayMinutes * 60_000,
      internal.notifications.deliver,
      { id: notificationId as Id<"notifications"> },
    );
  }
}
