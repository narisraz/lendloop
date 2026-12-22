import { defineTable } from "convex/server";
import { v } from "convex/values";

export const category = v.union(
  v.literal("power_tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("home_repair"),
  v.literal("other"),
);

export const condition = v.union(
  v.literal("like_new"),
  v.literal("good"),
  v.literal("worn"),
);

export const catalogTables = {
  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category,
    condition,
    description: v.string(),
    // Removed tools are kept so that past loans still have a name to show.
    removed: v.boolean(),
  })
    // Not redundant with the next one: it keeps the newest tools first.
    // eslint-disable-next-line @convex-dev/no-duplicate-indexes
    .index("by_removed", ["removed"])
    .index("by_removed_and_category", ["removed", "category"])
    .index("by_owner_and_removed", ["ownerId", "removed"]),
};
