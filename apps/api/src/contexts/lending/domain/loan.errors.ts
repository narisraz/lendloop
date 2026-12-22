import {
  ConflictError,
  ForbiddenError,
  InvalidError,
  NotFoundError,
} from "../../../shared/domain/domain-error";

export class InvalidDateError extends InvalidError {
  constructor() {
    super("Invalid date.");
  }
}

export class PeriodReversedError extends InvalidError {
  constructor() {
    super("The end date must be on or after the start date.");
  }
}

export class StartInThePastError extends InvalidError {
  constructor() {
    super("The start date is in the past.");
  }
}

export class OwnToolError extends InvalidError {
  constructor() {
    super("You cannot borrow your own tool.");
  }
}

export class LoanNotFoundError extends NotFoundError {
  constructor() {
    super("Request not found.");
  }
}

export class DatesTakenError extends ConflictError {
  constructor() {
    super("This tool is already lent on these dates.");
  }
}

export class AlreadyAskedError extends ConflictError {
  constructor() {
    super("You already asked for this tool on these dates.");
  }
}

export class AlreadyAnsweredError extends ConflictError {
  constructor() {
    super("This request was already answered.");
  }
}

export class DatesOverError extends ConflictError {
  constructor() {
    super("These dates are over.");
  }
}

export class NotCancellableError extends ConflictError {
  constructor() {
    super("This loan can no longer be cancelled.");
  }
}

export class NotOnLoanError extends ConflictError {
  constructor() {
    super("This tool is not out on loan.");
  }
}

export class OnlyOwnerAnswersError extends ForbiddenError {
  constructor() {
    super("Only the owner of the tool can answer.");
  }
}

export class OnlyOwnerConfirmsReturnError extends ForbiddenError {
  constructor() {
    super("Only the owner of the tool can confirm its return.");
  }
}

export class OnlyBorrowerCancelsError extends ForbiddenError {
  constructor() {
    super("Only the borrower can cancel.");
  }
}
