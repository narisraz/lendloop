import { assertAdmin, type Actor } from "../../../../shared/domain/actor";
import { MemberNotFoundError } from "../../domain/member.errors";
import type { MemberRepository } from "../../domain/member.repository";

export class SetTrustedLenderUseCase {
  constructor(private readonly members: MemberRepository) {}

  async execute(actor: Actor, id: string, trusted: boolean): Promise<void> {
    assertAdmin(actor);
    const member = await this.members.findById(id);
    if (!member) throw new MemberNotFoundError();
    member.vouch(trusted);
    await this.members.save(member);
  }
}
