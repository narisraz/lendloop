import { Member } from "../../domain/member.entity";
import { EmailMissingError } from "../../domain/member.errors";
import type { MemberRepository } from "../../domain/member.repository";

export interface Identity {
  token: string;
  name?: string;
  email?: string;
}

/** Creates or refreshes a profile, each time someone signs in. */
export class RegisterMemberUseCase {
  constructor(private readonly members: MemberRepository) {}

  async execute({ token, name, email }: Identity): Promise<void> {
    if (!email) throw new EmailMissingError();
    const profile = { name: name ?? "Neighbor", email };
    const member = await this.members.findByToken(token);
    if (!member) {
      await this.members.add(token, Member.join(profile));
    } else if (member.refresh(profile)) {
      await this.members.save(member);
    }
  }
}
