import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  editTool,
  listTool,
  removeAnyTool,
  removeOwnTool,
} from "./application/tools";
import { isDay, occupied } from "./domain/period";
import { execute } from "./infrastructure/adapters";
import { requireUser } from "./infrastructure/auth";
import { fail } from "./infrastructure/errors";
import { category, condition } from "./schema";

const PAGE = 100;
const details = {
  name: v.string(),
  category,
  condition,
  description: v.string(),
};

export const create = mutation({
  args: details,
  returns: v.id("tools"),
  handler: async (ctx, args) =>
    (await execute(ctx, (ports, actor) =>
      listTool(ports, actor, args),
    )) as Id<"tools">,
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...details },
  returns: v.null(),
  handler: async (ctx, { toolId, ...input }) => {
    await execute(ctx, (ports, actor) => editTool(ports, actor, toolId, input));
    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    await execute(ctx, (ports, actor) => removeOwnTool(ports, actor, toolId));
    return null;
  },
});

export const removeAsAdmin = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    await execute(ctx, (ports, actor) => removeAnyTool(ports, actor, toolId));
    return null;
  },
});

/** The only query open to visitors: a name and a category, nothing else. */
export const listPublic = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category })),
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_removed", (q) => q.eq("removed", false))
      .order("desc")
      .take(PAGE);
    return tools.map((t) => ({ name: t.name, category: t.category }));
  },
});

export const list = query({
  // `today` comes from the client because a cached query cannot follow the
  // clock. It only drives the display: mutations use the server's own date.
  args: { today: v.string(), category: v.optional(category) },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (!isDay(args.today)) fail("INVALID", "Invalid date.");
    const wanted = args.category;
    const tools = await (
      wanted
        ? ctx.db
            .query("tools")
            .withIndex("by_removed_and_category", (q) =>
              q.eq("removed", false).eq("category", wanted),
            )
        : ctx.db
            .query("tools")
            .withIndex("by_removed", (q) => q.eq("removed", false))
    )
      .order("desc")
      .take(PAGE);

    return Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get("users", tool.ownerId);
        const loans = await ctx.db
          .query("loans")
          .withIndex("by_tool_and_status", (q) =>
            q.eq("toolId", tool._id).eq("status", "approved"),
          )
          .collect();
        const current = loans.find((loan) => {
          const period = occupied(loan, args.today);
          return period.startDate <= args.today && args.today <= period.endDate;
        });
        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          ownerName: owner?.name ?? "Neighbor",
          trustedLender: owner?.trustedLender ?? false,
          mine: tool.ownerId === user._id,
          dueBack: current?.endDate ?? null,
        };
      }),
    );
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return ctx.db
      .query("tools")
      .withIndex("by_owner_and_removed", (q) =>
        q.eq("ownerId", user._id).eq("removed", false),
      )
      .order("desc")
      .take(PAGE);
  },
});
