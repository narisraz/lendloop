import type { Member, NewMember } from "./member.entity";

export interface MemberRepository {
  findById(id: string): Promise<Member | null>;
  /** `token` identifies the person at the sign-in provider. */
  findByToken(token: string): Promise<Member | null>;
  findByEmail(email: string): Promise<Member[]>;
  add(token: string, member: NewMember): Promise<void>;
  save(member: Member): Promise<void>;
}
