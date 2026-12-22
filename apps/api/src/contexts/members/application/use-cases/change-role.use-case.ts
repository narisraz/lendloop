import type { Role } from "../../domain/member.entity";
import { AmbiguousEmailError } from "../../domain/member.errors";
import type { MemberRepository } from "../../domain/member.repository";

/** Run by whoever operates the app, never from the app itself. */
export class ChangeRoleUseCase {
  constructor(private readonly members: MemberRepository) {}

  async execute(email: string, role: Role): Promise<void> {
    const matches = await this.members.findByEmail(email);
    if (matches.length !== 1) throw new AmbiguousEmailError(matches.length);
    matches[0].changeRole(role);
    await this.members.save(matches[0]);
  }
}
