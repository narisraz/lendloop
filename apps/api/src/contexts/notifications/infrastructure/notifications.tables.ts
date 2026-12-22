import { defineTable } from "convex/server";
import { v } from "convex/values";

export const notificationsTables = {
  // One row per message to one person. `key` makes every write idempotent.
  notifications: defineTable({
    key: v.string(),
    loanId: v.id("loans"),
    recipientId: v.id("users"),
    type: v.union(
      v.literal("requested"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
      v.literal("returned"),
      v.literal("overdue"),
    ),
    status: v.union(
      v.literal("pending"),
      v.literal("sent"),
      v.literal("failed"),
    ),
    attempts: v.number(),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_loan", ["loanId"]),
};
