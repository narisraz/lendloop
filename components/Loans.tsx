"use client";

import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, type ReactNode } from "react";
import type { api } from "@/convex/_generated/api";
import { formatDay, formatPeriod, formatTime, today } from "@/lib/format";
import { ToolPicture } from "./ToolPicture";

export type Loan = FunctionReturnType<typeof api.loans.listMine>[number];
type Activity = Loan["activity"][number];

export const isLate = (loan: Loan) =>
  loan.status === "approved" && loan.endDate < today();

export function LoanState({ loan }: { loan: Loan }) {
  if (isLate(loan))
    return (
      <span className="late">Overdue since {formatDay(loan.endDate)}</span>
    );
  if (loan.status === "approved") {
    return <>{loan.startDate <= today() ? "On loan" : "Approved"}</>;
  }
  const labels = {
    pending: "Waiting",
    declined: "Declined",
    cancelled: "Cancelled",
    returned: "Returned",
  };
  return <>{labels[loan.status]}</>;
}

export function LoanRow({
  loan,
  person,
  selected,
  onSelect,
  children,
}: {
  loan: Loan;
  person: string;
  selected: boolean;
  onSelect: () => void;
  children?: ReactNode;
}) {
  return (
    <li className="row">
      <ToolPicture category={loan.category} />
      <div>
        <h3>{loan.toolName}</h3>
        <p>
          {person}, {formatPeriod(loan.startDate, loan.endDate)}
        </p>
        <p>
          <strong>
            <LoanState loan={loan} />
          </strong>
          <button
            className="link"
            aria-pressed={selected}
            aria-label={`Activity: ${loan.toolName}, ${person}`}
            onClick={onSelect}
          >
            Activity
          </button>
        </p>
      </div>
      <div className="actions">{children}</div>
    </li>
  );
}

const SUBJECTS: Record<Activity["type"], string> = {
  requested: "Request",
  approved: "Approval",
  declined: "Refusal",
  cancelled: "Cancellation",
  returned: "Return",
  overdue: "Reminder",
};
const OUTCOMES: Record<Activity["status"], string> = {
  pending: "on its way to",
  sent: "sent to",
  failed: "could not be sent to",
};

export function activityText(loan: Loan, item: Activity): string {
  const toLender = item.type === "requested" || item.type === "cancelled";
  return `${SUBJECTS[item.type]} ${OUTCOMES[item.status]} ${toLender ? loan.lenderName : loan.borrowerName}`;
}

/** What the automation did for one loan. */
export function ActivityPanel({ loan }: { loan: Loan }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [loan._id]);
  return (
    <aside className="panel">
      <h2 ref={heading} tabIndex={-1}>
        {loan.toolName} activity
      </h2>
      {loan.activity.length === 0 && <p>No message yet.</p>}
      <ul>
        {loan.activity.map((item) => (
          <li
            key={`${item.type}-${item.at}`}
            className={item.status === "failed" ? "late" : undefined}
          >
            {activityText(loan, item)}
            <small>{formatTime(item.at)}</small>
          </li>
        ))}
      </ul>
    </aside>
  );
}
