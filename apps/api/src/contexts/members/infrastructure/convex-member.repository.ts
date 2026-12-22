import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type {
  MutationCtx,
  QueryCtx,
} from "../../../../convex/_generated/server";
import { Member, type NewMember } from "../domain/member.entity";
import type { MemberRepository } from "../domain/member.repository";

const toMember = ({ _id, name, email, role, trustedLender }: Doc<"users">) =>
  new Member(_id, { name, email, role, trustedLender });

export class ConvexMemberReader {
  constructor(private readonly db: QueryCtx["db"]) {}

  async findById(id: string): Promise<Member | null> {
    const doc = await this.db.get("users", id as Id<"users">);
    return doc && toMember(doc);
  }

  async findByToken(token: string): Promise<Member | null> {
    const doc = await this.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", token))
      .unique();
    return doc && toMember(doc);
  }

  /** Two are enough to know that an email is ambiguous. */
  async findByEmail(email: string): Promise<Member[]> {
    const docs = await this.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .take(2);
    return docs.map(toMember);
  }
}

export class ConvexMemberRepository
  extends ConvexMemberReader
  implements MemberRepository
{
  constructor(private readonly writer: MutationCtx["db"]) {
    super(writer);
  }

  async add(tokenIdentifier: string, member: NewMember): Promise<void> {
    await this.writer.insert("users", { tokenIdentifier, ...member });
  }

  async save(member: Member): Promise<void> {
    await this.writer.patch("users", member.id as Id<"users">, {
      name: member.name,
      email: member.email,
      role: member.role,
      trustedLender: member.isTrustedLender,
    });
  }
}
