import { v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
} from "../../../../convex/_generated/server";
import {
  executeAsMember,
  executeAsServer,
  readAsAdmin,
} from "../../../container";
import { translateErrors } from "../../../shared/infrastructure/convex-errors";
import { role } from "../infrastructure/members.tables";
import {
  requireIdentity,
  requireMember,
} from "../infrastructure/signed-in-member";

/** Creates or refreshes the caller's profile from their Clerk token. */
export const store = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await executeAsServer(ctx, async ({ registerMember }) => {
      const identity = await requireIdentity(ctx);
      await registerMember.execute({
        token: identity.tokenIdentifier,
        name: identity.givenName ?? identity.name,
        email: identity.email,
      });
    });
    return null;
  },
});

export const me = query({
  args: {},
  handler: (ctx) =>
    translateErrors(async () => {
      const { name, role, isTrustedLender } = await requireMember(ctx);
      return { name, role, trustedLender: isTrustedLender };
    }),
});

/** Everyone with at least one listing, for the admin page. */
export const listLenders = query({
  args: {},
  handler: (ctx) => readAsAdmin(ctx, ({ directory }) => directory.lenders()),
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, trusted }) => {
    await executeAsMember(ctx, ({ setTrustedLender }, actor) =>
      setTrustedLender.execute(actor, userId, trusted),
    );
    return null;
  },
});

/** Not callable from the app: run it from the Convex CLI or dashboard. */
export const setRole = internalMutation({
  args: { email: v.string(), role },
  returns: v.null(),
  handler: async (ctx, { email, role }) => {
    await executeAsServer(ctx, ({ changeRole }) =>
      changeRole.execute(email, role),
    );
    return null;
  },
});
