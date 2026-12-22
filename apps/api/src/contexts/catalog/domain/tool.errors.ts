import {
  ConflictError,
  ForbiddenError,
  InvalidError,
  NotFoundError,
} from "../../../shared/domain/domain-error";

export class ToolNameLengthError extends InvalidError {
  constructor() {
    super("The name must be 2 to 60 characters long.");
  }
}

export class DescriptionTooLongError extends InvalidError {
  constructor() {
    super("The description must be 300 characters or less.");
  }
}

export class ToolNotFoundError extends NotFoundError {
  constructor() {
    super("Tool not found.");
  }
}

export class NotToolOwnerError extends ForbiddenError {
  constructor() {
    super("You can only change your own tools.");
  }
}

export class ToolOnLoanError extends ConflictError {
  constructor() {
    super("This tool has an approved loan. Finish it first.");
  }
}
