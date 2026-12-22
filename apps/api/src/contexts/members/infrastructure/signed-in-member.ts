import type { QueryCtx } from "../../../../convex/_generated/server";
import type { Member } from "../domain/member.entity";
import {
  AccountNotReadyError,
  NotSignedInError,
} from "../domain/member.errors";
import { ConvexMemberReader } from "./convex-member.repository";

type SignedInCtx = Pick<QueryCtx, "auth" | "db">;

export async function requireIdentity(ctx: Pick<QueryCtx, "auth">) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new NotSignedInError();
  return identity;
}

/** The person behind a call, from the token Clerk signed. */
export async function requireMember(ctx: SignedInCtx): Promise<Member> {
  const { tokenIdentifier } = await requireIdentity(ctx);
  const member = await new ConvexMemberReader(ctx.db).findByToken(
    tokenIdentifier,
  );
  if (!member) throw new AccountNotReadyError();
  return member;
}
