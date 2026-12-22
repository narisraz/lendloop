import { DomainError } from "./errors";

/** The person who acts, as established by the sign-in, never by the client. */
export interface Actor {
  id: string;
  isAdmin: boolean;
}

export function assertAdmin(actor: Actor): void {
  if (!actor.isAdmin) {
    throw new DomainError("FORBIDDEN", "Only admins can do this.");
  }
}
