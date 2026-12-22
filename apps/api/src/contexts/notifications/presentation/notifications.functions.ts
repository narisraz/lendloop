import { v } from "convex/values";
import { internal } from "../../../../convex/_generated/api";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
} from "../../../../convex/_generated/server";
import { executeAsServer, readAnonymously } from "../../../container";
import type { Message } from "../application/use-cases/compose-message.use-case";
import { postToN8n } from "../infrastructure/n8n-webhook";

export const message = internalQuery({
  args: { id: v.id("notifications") },
  handler: (ctx, { id }): Promise<Message | null> =>
    readAnonymously(ctx, ({ composeMessage }) => composeMessage.execute(id)),
});

export const deliver = internalAction({
  args: { id: v.id("notifications") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const message = await ctx.runQuery(internal.notifications.message, { id });
    if (!message) return null;
    const delivered = await postToN8n(
      env.N8N_WEBHOOK_URL,
      env.CONVEX_TO_N8N_SECRET ?? "",
      message,
    );
    await ctx.runMutation(internal.notifications.recordAttempt, {
      id,
      delivered,
    });
    return null;
  },
});

export const recordAttempt = internalMutation({
  args: { id: v.id("notifications"), delivered: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, delivered }) => {
    await executeAsServer(ctx, ({ recordAttempt }) =>
      recordAttempt.execute(id, delivered),
    );
    return null;
  },
});

export const claimOverdue = internalMutation({
  args: {},
  handler: (ctx) =>
    executeAsServer(ctx, ({ claimOverdueReminders }) =>
      claimOverdueReminders.execute(),
    ),
});

export const confirm = internalMutation({
  args: {
    key: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
  },
  returns: v.boolean(),
  handler: (ctx, { key, status }) =>
    executeAsServer(ctx, ({ confirmMessage }) =>
      confirmMessage.execute(key, status),
    ),
});
