import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import {
  approveLoan,
  cancelLoan,
  declineLoan,
  requestLoan,
  returnTool,
} from "./application/loans";
import { execute } from "./infrastructure/adapters";
import { requireAdmin, requireUser } from "./infrastructure/auth";

const PAGE = 100;

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  returns: v.id("loans"),
  handler: async (ctx, args) =>
    (await execute(ctx, (ports, actor) =>
      requestLoan(ports, actor, args),
    )) as Id<"loans">,
});

export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await execute(ctx, (ports, actor) => approveLoan(ports, actor, loanId));
    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await execute(ctx, (ports, actor) => declineLoan(ports, actor, loanId));
    return null;
  },
});

export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await execute(ctx, (ports, actor) => cancelLoan(ports, actor, loanId));
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await execute(ctx, (ports, actor) => returnTool(ports, actor, loanId));
    return null;
  },
});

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
