/** One message about a loan, and what became of it. */
export interface LoanActivityEntry {
  type:
    | "requested"
    | "approved"
    | "declined"
    | "cancelled"
    | "returned"
    | "overdue";
  status: "pending" | "sent" | "failed";
  at: number;
}

/** What `lending` shows about the messages sent for a loan. */
export interface LoanActivity {
  ofLoan(loanId: string): Promise<LoanActivityEntry[]>;
}
