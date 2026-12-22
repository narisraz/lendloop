import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";
import { fail } from "./lib/errors";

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

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { userId, trusted }) => {
    await requireAdmin(ctx);
    if (!(await ctx.db.get("users", userId)))
      fail("NOT_FOUND", "User not found.");
    await ctx.db.patch("users", userId, { trustedLender: trusted });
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
