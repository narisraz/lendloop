import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  internalAction,
  internalMutation,
  internalQuery,
  type MutationCtx,
  env,
} from "./_generated/server";
import { toDay } from "./lib/dates";
import { sign } from "./lib/signature";

const MAX_ATTEMPTS = 5;
const PAGE = 100;

type EventType = Doc<"notifications">["type"];

/** Who needs to hear about each event. */
function recipientOf(loan: Doc<"loans">, type: EventType) {
  return type === "requested" || type === "cancelled"
    ? loan.lenderId
    : loan.borrowerId;
}

/**
 * Records the message in the same transaction as the change it announces, then
 * sends it from an action. A crash or an n8n outage cannot lose it.
 */
export async function enqueue(
  ctx: MutationCtx,
  loan: Doc<"loans">,
  type: Exclude<EventType, "overdue">,
) {
  const id = await ctx.db.insert("notifications", {
    key: `${loan._id}:${type}`,
    loanId: loan._id,
    recipientId: recipientOf(loan, type),
    type,
    status: "pending",
    attempts: 0,
    updatedAt: Date.now(),
  });
  await ctx.scheduler.runAfter(0, internal.notifications.deliver, { id });
}

/** Only what the message needs: no ids, no address of the other person. */
export const payload = internalQuery({
  args: { id: v.id("notifications") },
  handler: async (ctx, { id }) => {
    const n = await ctx.db.get("notifications", id);
    if (!n || n.status !== "pending") return null;
    const loan = await ctx.db.get("loans", n.loanId);
    const recipient = await ctx.db.get("users", n.recipientId);
    const tool = loan && (await ctx.db.get("tools", loan.toolId));
    if (!loan || !recipient || !tool) return null;
    return {
      key: n.key,
      type: n.type,
      toolName: tool.name,
      startDate: loan.startDate,
      endDate: loan.endDate,
      recipient: { name: recipient.name, email: recipient.email },
    };
  },
});

export const deliver = internalAction({
  args: { id: v.id("notifications") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const data = await ctx.runQuery(internal.notifications.payload, { id });
    if (!data) return null;
    let delivered = false;
    try {
      const body = JSON.stringify(data);
      const timestamp = String(Date.now());
      const response = await fetch(env.N8N_WEBHOOK_URL, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-lendloop-timestamp": timestamp,
          "x-lendloop-signature": await sign(
            env.CONVEX_TO_N8N_SECRET ?? "",
            timestamp,
            body,
          ),
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`n8n answered ${response.status}`);
      delivered = true;
    } catch (error) {
      // The key identifies the event without logging anyone's details.
      console.error(`Delivery failed for ${data.key}`, String(error));
    }
    await ctx.runMutation(internal.notifications.recordAttempt, {
      id,
      delivered,
    });
    return null;
  },
});

/**
 * An accepted webhook is not a sent message: n8n confirms that with a write-back.
 * A refused one is retried after 1, 2, 4 and 8 minutes, then marked as failed.
 */
export const recordAttempt = internalMutation({
  args: { id: v.id("notifications"), delivered: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { id, delivered }) => {
    const n = await ctx.db.get("notifications", id);
    if (!n || n.status !== "pending") return null;
    const attempts = n.attempts + 1;
    const exhausted = !delivered && attempts >= MAX_ATTEMPTS;
    await ctx.db.patch("notifications", id, {
      attempts,
      status: exhausted ? "failed" : "pending",
      updatedAt: Date.now(),
    });
    if (!delivered && !exhausted) {
      await ctx.scheduler.runAfter(
        60_000 * 2 ** (attempts - 1),
        internal.notifications.deliver,
        { id },
      );
    }
    return null;
  },
});

/**
 * Opens today's reminder for each overdue loan and returns those not sent yet.
 * Calling it again the same day creates nothing new.
 */
export const claimOverdue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const today = toDay(Date.now());
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_and_end", (q) =>
        q.eq("status", "approved").lt("endDate", today),
      )
      .take(PAGE);
    const reminders = [];
    for (const loan of loans) {
      const key = `${loan._id}:overdue:${today}`;
      const existing = await ctx.db
        .query("notifications")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique();
      if (existing?.status === "sent") continue;
      const borrower = await ctx.db.get("users", loan.borrowerId);
      const tool = await ctx.db.get("tools", loan.toolId);
      if (!borrower || !tool) continue;
      if (!existing) {
        await ctx.db.insert("notifications", {
          key,
          loanId: loan._id,
          recipientId: loan.borrowerId,
          type: "overdue",
          status: "pending",
          attempts: 0,
          updatedAt: Date.now(),
        });
      }
      reminders.push({
        key,
        toolName: tool.name,
        endDate: loan.endDate,
        recipient: { name: borrower.name, email: borrower.email },
      });
    }
    return reminders;
  },
});

/** Write-back from n8n. "sent" is final, so a late or repeated call is harmless. */
export const confirm = internalMutation({
  args: {
    key: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
  },
  returns: v.boolean(),
  handler: async (ctx, { key, status }) => {
    const n = await ctx.db
      .query("notifications")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!n) return false;
    if (n.status !== "sent" && n.status !== status) {
      await ctx.db.patch("notifications", n._id, {
        status,
        updatedAt: Date.now(),
      });
    }
    return true;
  },
});
