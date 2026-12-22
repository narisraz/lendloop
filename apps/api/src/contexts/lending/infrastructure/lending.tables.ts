import { defineTable } from "convex/server";
import { v } from "convex/values";

export const lendingTables = {
  // A request and the loan it becomes are the same document.
  // Dates are inclusive UTC days, written YYYY-MM-DD.
  loans: defineTable({
    toolId: v.id("tools"),
    lenderId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
      v.literal("returned"),
    ),
  })
    .index("by_tool_and_status", ["toolId", "status"])
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_status_and_end", ["status", "endDate"]),
};
