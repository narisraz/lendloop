export type Role = "admin" | "user";

/** What the sign-in provider knows about a person. */
export interface Profile {
  name: string;
  email: string;
}

interface MemberProps extends Profile {
  role: Role;
  trustedLender: boolean;
}

/** A neighbor with an account. */
export class Member {
  constructor(
    readonly id: string,
    private props: MemberProps,
  ) {}

  /** Nobody chooses their role: everyone starts as a user. */
  static join(profile: Profile): MemberProps {
    return { ...profile, role: "user", trustedLender: false };
  }

  get name(): string {
    return this.props.name;
  }

  get email(): string {
    return this.props.email;
  }

  get role(): Role {
    return this.props.role;
  }

  get isTrustedLender(): boolean {
    return this.props.trustedLender;
  }

  /** Returns whether anything changed. Never touches the role or the badge. */
  refresh({ name, email }: Profile): boolean {
    if (name === this.name && email === this.email) return false;
    this.props = { ...this.props, name, email };
    return true;
  }

  vouch(trusted: boolean): void {
    this.props = { ...this.props, trustedLender: trusted };
  }

  changeRole(role: Role): void {
    this.props = { ...this.props, role };
  }
}

export type NewMember = MemberProps;
