export type ErrorCode =
  "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "INVALID" | "CONFLICT";

/** A rule said no. The message is written for the person using the app. */
export abstract class DomainError extends Error {
  abstract readonly code: ErrorCode;
}

export class UnauthenticatedError extends DomainError {
  readonly code = "UNAUTHENTICATED";
}

export class ForbiddenError extends DomainError {
  readonly code = "FORBIDDEN";
}

export class NotFoundError extends DomainError {
  readonly code = "NOT_FOUND";
}

export class InvalidError extends DomainError {
  readonly code = "INVALID";
}

export class ConflictError extends DomainError {
  readonly code = "CONFLICT";
}
