import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";
import { isDay, occupied, overlaps, toDay } from "./lib/dates";
import { fail } from "./lib/errors";
import { enqueue } from "./notifications";

const PAGE = 100;

function loansOf(
  ctx: QueryCtx,
  toolId: Doc<"loans">["toolId"],
  status: Doc<"loans">["status"],
) {
  return ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) =>
      q.eq("toolId", toolId).eq("status", status),
    )
    .collect();
}

async function isTaken(
  ctx: QueryCtx,
  toolId: Doc<"loans">["toolId"],
  period: { startDate: string; endDate: string },
  today: string,
) {
  const approved = await loansOf(ctx, toolId, "approved");
  return approved.some((loan) => overlaps(occupied(loan, today), period));
}

async function describe(ctx: QueryCtx, loan: Doc<"loans">) {
  const [tool, lender, borrower, notifications] = await Promise.all([
    ctx.db.get("tools", loan.toolId),
    ctx.db.get("users", loan.lenderId),
    ctx.db.get("users", loan.borrowerId),
    ctx.db
      .query("notifications")
      .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
      .order("desc")
      .take(10),
  ]);
  return {
    _id: loan._id,
    toolName: tool?.name ?? "Removed tool",
    category: tool?.category ?? ("other" as const),
    lenderName: lender?.name ?? "Neighbor",
    lenderTrusted: lender?.trustedLender ?? false,
    borrowerName: borrower?.name ?? "Neighbor",
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    activity: notifications.map((n) => ({
      type: n.type,
      status: n.status,
      at: n.updatedAt,
    })),
  };
}

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  returns: v.id("loans"),
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const user = await requireUser(ctx);
    const today = toDay(Date.now());
    if (!isDay(startDate) || !isDay(endDate)) fail("INVALID", "Invalid date.");
    if (startDate < today) fail("INVALID", "The start date is in the past.");
    if (endDate < startDate) {
      fail("INVALID", "The end date must be on or after the start date.");
    }
    const tool = await ctx.db.get("tools", toolId);
    if (!tool || tool.removed) fail("NOT_FOUND", "Tool not found.");
    if (tool.ownerId === user._id) {
      fail("INVALID", "You cannot borrow your own tool.");
    }
    const period = { startDate, endDate };
    if (await isTaken(ctx, toolId, period, today)) {
      fail("CONFLICT", "This tool is already lent on these dates.");
    }
    const pending = await loansOf(ctx, toolId, "pending");
    if (pending.some((l) => l.borrowerId === user._id && overlaps(l, period))) {
      fail("CONFLICT", "You already asked for this tool on these dates.");
    }
    const loanId = await ctx.db.insert("loans", {
      toolId,
      lenderId: tool.ownerId,
      borrowerId: user._id,
      ...period,
      status: "pending",
    });
    await enqueue(ctx, (await ctx.db.get("loans", loanId))!, "requested");
    return loanId;
  },
});

export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) fail("NOT_FOUND", "Request not found.");
    if (loan.lenderId !== user._id) {
      fail("FORBIDDEN", "Only the owner of the tool can answer.");
    }
    if (loan.status !== "pending") {
      fail("CONFLICT", "This request was already answered.");
    }
    const today = toDay(Date.now());
    if (loan.endDate < today) fail("CONFLICT", "These dates are over.");
    if (await isTaken(ctx, loan.toolId, loan, today)) {
      fail("CONFLICT", "This tool is already lent on these dates.");
    }
    await ctx.db.patch("loans", loanId, { status: "approved" });
    await enqueue(ctx, loan, "approved");
    // The other requests for the same days can no longer be approved.
    for (const other of await loansOf(ctx, loan.toolId, "pending")) {
      if (other._id !== loanId && overlaps(other, loan)) {
        await ctx.db.patch("loans", other._id, { status: "declined" });
        await enqueue(ctx, other, "declined");
      }
    }
    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) fail("NOT_FOUND", "Request not found.");
    if (loan.lenderId !== user._id) {
      fail("FORBIDDEN", "Only the owner of the tool can answer.");
    }
    if (loan.status !== "pending") {
      fail("CONFLICT", "This request was already answered.");
    }
    await ctx.db.patch("loans", loanId, { status: "declined" });
    await enqueue(ctx, loan, "declined");
    return null;
  },
});

export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) fail("NOT_FOUND", "Request not found.");
    if (loan.borrowerId !== user._id) {
      fail("FORBIDDEN", "Only the borrower can cancel.");
    }
    const notStarted =
      loan.status === "approved" && loan.startDate > toDay(Date.now());
    if (loan.status !== "pending" && !notStarted) {
      fail("CONFLICT", "This loan can no longer be cancelled.");
    }
    await ctx.db.patch("loans", loanId, { status: "cancelled" });
    await enqueue(ctx, loan, "cancelled");
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) fail("NOT_FOUND", "Loan not found.");
    if (loan.lenderId !== user._id) {
      fail("FORBIDDEN", "Only the owner of the tool can confirm its return.");
    }
    if (loan.status !== "approved" || loan.startDate > toDay(Date.now())) {
      fail("CONFLICT", "This tool is not out on loan.");
    }
    await ctx.db.patch("loans", loanId, { status: "returned" });
    await enqueue(ctx, loan, "returned");
    return null;
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(PAGE);
    return Promise.all(loans.map((loan) => describe(ctx, loan)));
  },
});

export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .take(PAGE);
    return Promise.all(loans.map((loan) => describe(ctx, loan)));
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").take(PAGE);
    return Promise.all(loans.map((loan) => describe(ctx, loan)));
  },
});
