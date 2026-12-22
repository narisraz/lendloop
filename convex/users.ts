import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { setTrustedLender as changeTrustedLender } from "./application/tools";
import { execute } from "./infrastructure/adapters";
import { requireAdmin, requireUser } from "./infrastructure/auth";
import { fail } from "./infrastructure/errors";

/** Creates or refreshes the caller's profile from their Clerk token. */
export const store = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) fail("UNAUTHENTICATED", "Sign in to continue.");
    if (!identity.email)
      fail("INVALID", "Your account needs an email address.");
    const profile = {
      name: identity.givenName ?? identity.name ?? "Neighbor",
      email: identity.email,
    };
    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();
    if (existing) {
      if (existing.name !== profile.name || existing.email !== profile.email) {
        await ctx.db.patch("users", existing._id, profile);
      }
    } else {
      await ctx.db.insert("users", {
        ...profile,
        tokenIdentifier: identity.tokenIdentifier,
        role: "user",
        trustedLender: false,
      });
    }
    return null;
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const { _id, name, role, trustedLender } = await requireUser(ctx);
    return { _id, name, role, trustedLender };
  },
});

/** Everyone with at least one listing, for the admin page. */
export const listLenders = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").order("desc").take(100);
    const lenders = await Promise.all(
      users.map(async (user) => {
        const tools = await ctx.db
          .query("tools")
          .withIndex("by_owner_and_removed", (q) =>
            q.eq("ownerId", user._id).eq("removed", false),
          )
          .take(100);
        return {
          _id: user._id,
          name: user.name,
          trustedLender: user.trustedLender,
          toolCount: tools.length,
        };
      }),
    );
    return lenders.filter((l) => l.toolCount > 0 || l.trustedLender);
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, trusted }) => {
    await execute(ctx, (ports, actor) =>
      changeTrustedLender(ports, actor, userId, trusted),
    );
    return null;
  },
});

/** Not callable from the app: run it from the Convex CLI or dashboard. */
export const setRole = internalMutation({
  args: {
    email: v.string(),
    role: v.union(v.literal("admin"), v.literal("user")),
  },
  returns: v.null(),
  handler: async (ctx, { email, role }) => {
    const matches = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .take(2);
    if (matches.length !== 1) {
      fail(
        "NOT_FOUND",
        `Expected one user with this email, found ${matches.length}.`,
      );
    }
    await ctx.db.patch("users", matches[0]._id, { role });
    return null;
  },
});
