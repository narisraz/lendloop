import { v } from "convex/values";
import type { Id } from "../../../../convex/_generated/dataModel";
import { mutation, query } from "../../../../convex/_generated/server";
import { executeAsMember, readAsAdmin, readAsMember } from "../../../container";

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  returns: v.id("loans"),
  handler: async (ctx, args) =>
    (await executeAsMember(ctx, ({ requestLoan }, actor) =>
      requestLoan.execute(actor, args),
    )) as Id<"loans">,
});

export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await executeAsMember(ctx, ({ approveLoan }, actor) =>
      approveLoan.execute(actor, loanId),
    );
    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await executeAsMember(ctx, ({ declineLoan }, actor) =>
      declineLoan.execute(actor, loanId),
    );
    return null;
  },
});

export const cancel = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await executeAsMember(ctx, ({ cancelLoan }, actor) =>
      cancelLoan.execute(actor, loanId),
    );
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, { loanId }) => {
    await executeAsMember(ctx, ({ confirmReturn }, actor) =>
      confirmReturn.execute(actor, loanId),
    );
    return null;
  },
});

export const listMine = query({
  args: {},
  handler: (ctx) =>
    readAsMember(ctx, ({ loanBook }, reader) => loanBook.ofBorrower(reader.id)),
});

export const listIncoming = query({
  args: {},
  handler: (ctx) =>
    readAsMember(ctx, ({ loanBook }, reader) => loanBook.ofLender(reader.id)),
});

export const listAll = query({
  args: {},
  handler: (ctx) => readAsAdmin(ctx, ({ loanBook }) => loanBook.all()),
});
