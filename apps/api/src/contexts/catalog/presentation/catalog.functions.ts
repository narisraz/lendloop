import { v } from "convex/values";
import type { Id } from "../../../../convex/_generated/dataModel";
import { mutation, query } from "../../../../convex/_generated/server";
import {
  executeAsMember,
  readAnonymously,
  readAsMember,
} from "../../../container";
import { isDay } from "../../../shared/domain/day";
import { InvalidError } from "../../../shared/domain/domain-error";
import { category, condition } from "../infrastructure/catalog.tables";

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
    (await executeAsMember(ctx, ({ listTool }, actor) =>
      listTool.execute(actor, args),
    )) as Id<"tools">,
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...details },
  returns: v.null(),
  handler: async (ctx, { toolId, ...input }) => {
    await executeAsMember(ctx, ({ editTool }, actor) =>
      editTool.execute(actor, toolId, input),
    );
    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    await executeAsMember(ctx, ({ removeOwnTool }, actor) =>
      removeOwnTool.execute(actor, toolId),
    );
    return null;
  },
});

export const removeAsAdmin = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, { toolId }) => {
    await executeAsMember(ctx, ({ removeAnyTool }, actor) =>
      removeAnyTool.execute(actor, toolId),
    );
    return null;
  },
});

/** The only query open to visitors. */
export const listPublic = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category })),
  handler: (ctx) => readAnonymously(ctx, ({ board }) => board.publicTools()),
});

export const list = query({
  // `today` comes from the client because a cached query cannot follow the
  // clock. It only drives the display: mutations use the server's own date.
  args: { today: v.string(), category: v.optional(category) },
  handler: (ctx, { today, category }) =>
    readAsMember(ctx, async ({ board }, reader) => {
      if (!isDay(today)) throw new InvalidError("Invalid date.");
      return board.tools(reader.id, today, category);
    }),
});

export const listMine = query({
  args: {},
  handler: (ctx) =>
    readAsMember(ctx, ({ board }, reader) => board.ofOwner(reader.id)),
});
