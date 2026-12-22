import {
  InvalidError,
  NotFoundError,
  UnauthenticatedError,
} from "../../../shared/domain/domain-error";

export class NotSignedInError extends UnauthenticatedError {
  constructor() {
    super("Sign in to continue.");
  }
}

export class AccountNotReadyError extends UnauthenticatedError {
  constructor() {
    super("Your account is not ready yet.");
  }
}

export class EmailMissingError extends InvalidError {
  constructor() {
    super("Your account needs an email address.");
  }
}

export class MemberNotFoundError extends NotFoundError {
  constructor() {
    super("User not found.");
  }
}

export class AmbiguousEmailError extends NotFoundError {
  constructor(found: number) {
    super(`Expected one user with this email, found ${found}.`);
  }
}
