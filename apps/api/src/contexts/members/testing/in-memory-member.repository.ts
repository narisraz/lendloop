import { Member, type NewMember } from "../domain/member.entity";
import type { MemberRepository } from "../domain/member.repository";

export class InMemoryMemberRepository implements MemberRepository {
  private readonly members = new Map<string, Member>();

  async findById(id: string) {
    return this.members.get(id) ?? null;
  }

  /** Here a member's id is their token. */
  async findByToken(token: string) {
    return this.findById(token);
  }

  async findByEmail(email: string) {
    return [...this.members.values()].filter((m) => m.email === email);
  }

  async add(token: string, member: NewMember) {
    await this.save(new Member(token, member));
  }

  async save(member: Member) {
    this.members.set(member.id, member);
  }
}
