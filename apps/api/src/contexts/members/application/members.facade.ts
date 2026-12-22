import type { MemberRepository } from "../domain/member.repository";

export interface MemberCard {
  name: string;
  trustedLender: boolean;
}

export interface MemberContact {
  name: string;
  email: string;
}

/** What the other contexts may ask about a member. */
export class MembersFacade {
  constructor(private readonly members: Pick<MemberRepository, "findById">) {}

  /** Safe to show to any neighbor: no email. */
  async card(id: string): Promise<MemberCard> {
    const member = await this.members.findById(id);
    return {
      name: member?.name ?? "Neighbor",
      trustedLender: member?.isTrustedLender ?? false,
    };
  }

  /** Only for writing to this person. */
  async contact(id: string): Promise<MemberContact | null> {
    const member = await this.members.findById(id);
    return member && { name: member.name, email: member.email };
  }
}
