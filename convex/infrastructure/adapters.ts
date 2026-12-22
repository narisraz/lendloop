import type { Ports } from "../application/ports";
import type { Actor } from "../domain/actor";
import { recipientOf } from "../domain/events";
import type { Loan } from "../domain/loan";
import { toDay } from "../domain/period";
import type { Tool } from "../domain/tool";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { requireUser } from "./auth";
import { translateErrors } from "./errors";

// Ids are plain strings in the domain. Every id that reaches these casts was
// checked by a `v.id()` validator, or read from the database.
const toolId = (id: string) => id as Id<"tools">;
const loanId = (id: string) => id as Id<"loans">;
const userId = (id: string) => id as Id<"users">;

const toTool = ({ _id, _creationTime, ...tool }: Doc<"tools">): Tool => {
  void _creationTime;
  return { id: _id, ...tool };
};
const toLoan = ({ _id, _creationTime, ...loan }: Doc<"loans">): Loan => {
  void _creationTime;
  return { id: _id, ...loan };
};

function convexPorts(ctx: MutationCtx): Ports {
  return {
    tools: {
      async find(id) {
        const doc = await ctx.db.get("tools", toolId(id));
        return doc && toTool(doc);
      },
      add: (ownerId, details) =>
        ctx.db.insert("tools", {
          ...details,
          ownerId: userId(ownerId),
          removed: false,
        }),
      async save({ id, name, category, condition, description, removed }) {
        await ctx.db.patch("tools", toolId(id), {
          name,
          category,
          condition,
          description,
          removed,
        });
      },
    },
    loans: {
      async find(id) {
        const doc = await ctx.db.get("loans", loanId(id));
        return doc && toLoan(doc);
      },
      async ofTool(id, status) {
        const docs = await ctx.db
          .query("loans")
          .withIndex("by_tool_and_status", (q) =>
            q.eq("toolId", toolId(id)).eq("status", status),
          )
          .collect();
        return docs.map(toLoan);
      },
      async add(loan) {
        const id = await ctx.db.insert("loans", {
          ...loan,
          toolId: toolId(loan.toolId),
          lenderId: userId(loan.lenderId),
          borrowerId: userId(loan.borrowerId),
        });
        return { id, ...loan };
      },
      async save({ id, status }) {
        await ctx.db.patch("loans", loanId(id), { status });
      },
    },
    users: {
      exists: async (id) => (await ctx.db.get("users", userId(id))) !== null,
      setTrustedLender: (id, trusted) =>
        ctx.db.patch("users", userId(id), { trustedLender: trusted }),
    },
    events: {
      /**
       * An outbox: the message is saved in the same transaction as the change
       * it announces, then sent by an action. An outage cannot lose it.
       */
      async publish(type, loan) {
        const id = await ctx.db.insert("notifications", {
          key: `${loan.id}:${type}`,
          loanId: loanId(loan.id),
          recipientId: userId(recipientOf(loan, type)),
          type,
          status: "pending",
          attempts: 0,
          updatedAt: Date.now(),
        });
        await ctx.scheduler.runAfter(0, internal.notifications.deliver, { id });
      },
    },
    clock: { today: () => toDay(Date.now()) },
  };
}

/** Runs a use case for the person who is signed in. */
export async function execute<T>(
  ctx: MutationCtx,
  useCase: (ports: Ports, actor: Actor) => Promise<T>,
): Promise<T> {
  const user = await requireUser(ctx);
  const actor = { id: user._id, isAdmin: user.role === "admin" };
  return translateErrors(() => useCase(convexPorts(ctx), actor));
}
