// Public entry point of `members`: the neighbors, their role and their badge.
// The other contexts import this file only.
export {
  MembersFacade,
  type MemberCard,
  type MemberContact,
} from "./application/members.facade";
export type { ToolCounts } from "./application/ports/tool-counts";
export { ChangeRoleUseCase } from "./application/use-cases/change-role.use-case";
export { RegisterMemberUseCase } from "./application/use-cases/register-member.use-case";
export { SetTrustedLenderUseCase } from "./application/use-cases/set-trusted-lender.use-case";
export { ConvexMemberDirectory } from "./infrastructure/convex-member.directory";
export {
  ConvexMemberReader,
  ConvexMemberRepository,
} from "./infrastructure/convex-member.repository";
export {
  requireIdentity,
  requireMember,
} from "./infrastructure/signed-in-member";
