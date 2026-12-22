export type NotificationType =
  "requested" | "approved" | "declined" | "cancelled" | "returned" | "overdue";
export type NotificationStatus = "pending" | "sent" | "failed";

interface Parties {
  loanId: string;
  lenderId: string;
  borrowerId: string;
}

export interface NewNotification {
  /** One per message: it makes every write idempotent. */
  key: string;
  loanId: string;
  recipientId: string;
  type: NotificationType;
}

const MAX_ATTEMPTS = 5;

/** What the borrower does is news for the lender, and the other way round. */
export const isForLender = (type: NotificationType): boolean =>
  type === "requested" || type === "cancelled";

/** One message to one person about a loan. */
export class Notification {
  constructor(
    readonly id: string,
    private readonly message: NewNotification,
    private _status: NotificationStatus,
    private _attempts: number,
  ) {}

  static about(
    type: NotificationType,
    { loanId, lenderId, borrowerId }: Parties,
  ): NewNotification {
    return {
      key: `${loanId}:${type}`,
      loanId,
      recipientId: isForLender(type) ? lenderId : borrowerId,
      type,
    };
  }

  /** At most one reminder a day for a late loan. */
  static overdue(parties: Parties, today: string): NewNotification {
    const notification = Notification.about("overdue", parties);
    return { ...notification, key: `${notification.key}:${today}` };
  }

  get key(): string {
    return this.message.key;
  }

  get type(): NotificationType {
    return this.message.type;
  }

  get loanId(): string {
    return this.message.loanId;
  }

  get recipientId(): string {
    return this.message.recipientId;
  }

  get status(): NotificationStatus {
    return this._status;
  }

  get attempts(): number {
    return this._attempts;
  }

  /**
   * An accepted event is not a sent message: n8n confirms that later. A refused
   * one is retried after 1, 2, 4 and 8 minutes, then marked as failed.
   * Returns the minutes to wait before the next try, or null.
   */
  recordAttempt(delivered: boolean): number | null {
    this._attempts += 1;
    if (delivered) return null;
    if (this._attempts >= MAX_ATTEMPTS) {
      this._status = "failed";
      return null;
    }
    return 2 ** (this._attempts - 1);
  }

  /**
   * "sent" is final, so a late or repeated call is harmless.
   * Returns whether anything changed.
   */
  confirm(status: "sent" | "failed"): boolean {
    if (this._status === "sent" || this._status === status) return false;
    this._status = status;
    return true;
  }
}
