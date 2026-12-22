import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";
import { isDay, occupied } from "./lib/dates";
import { fail } from "./lib/errors";
import { enqueue } from "./notifications";
import { category, condition } from "./schema";

const PAGE = 100;
const fields = {
  name: v.string(),
  category,
  condition,
  description: v.string(),
};

function clean<T extends { name: string; description: string }>(input: T): T {
  const name = input.name.trim();
  const description = input.description.trim();
  if (name.length < 2 || name.length > 60) {
    fail("INVALID", "The name must be 2 to 60 characters long.");
  }
  if (description.length > 300) {
    fail("INVALID", "The description must be 300 characters or less.");
  }
  return { ...input, name, description };
}

async function ownTool(
  ctx: MutationCtx,
  toolId: Id<"tools">,
  userId: Id<"users">,
): Promise<Doc<"tools">> {
  const tool = await ctx.db.get("tools", toolId);
  if (!tool || tool.removed) fail("NOT_FOUND", "Tool not found.");
  if (tool.ownerId !== userId) {
    fail("FORBIDDEN", "You can only change your own tools.");
  }
  return tool;
}

/** Hides the tool and declines the requests nobody can answer any more. */
async function takeDown(ctx: MutationCtx, toolId: Id<"tools">) {
  await ctx.db.patch("tools", toolId, { removed: true });
  const pending = await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) =>
      q.eq("toolId", toolId).eq("status", "pending"),
    )
    .collect();
  for (const loan of pending) {
    await ctx.db.patch("loans", loan._id, { status: "declined" });
    await enqueue(ctx, loan, "declined");
  }
}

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

export const create = mutation({
  args: fields,
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    return ctx.db.insert("tools", {
      ...clean(args),
      ownerId: user._id,
      removed: false,
    });
  },
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...fields },
  returns: v.null(),
  handler: async (ctx, { toolId, ...input }) => {
    const user = await requireUser(ctx);
    await ownTool(ctx, toolId, user._id);
    await ctx.db.patch("tools", toolId, clean(input));
    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    const user = await requireUser(ctx);
    await ownTool(ctx, toolId, user._id);
    const active = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", toolId).eq("status", "approved"),
      )
      .first();
    if (active) {
      fail("CONFLICT", "This tool has an approved loan. Finish it first.");
    }
    await takeDown(ctx, toolId);
    return null;
  },
});

/** Admins can take down any listing. A loan in progress still runs to its end. */
export const removeAsAdmin = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    await requireAdmin(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool || tool.removed) fail("NOT_FOUND", "Tool not found.");
    await takeDown(ctx, toolId);
    return null;
  },
});
