"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActionButton } from "@/components/ActionButton";
import { ActivityPanel, LoanRow, type Loan } from "@/components/Loans";
import { api } from "@/convex/_generated/api";
import { today } from "@/lib/format";

const canCancel = (loan: Loan) =>
  loan.status === "pending" ||
  (loan.status === "approved" && loan.startDate > today());

export default function RequestsPage() {
  const loans = useQuery(api.loans.listMine, {});
  const cancel = useMutation(api.loans.cancel);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = loans?.find((loan) => loan._id === selectedId) ?? loans?.[0];

  return (
    <>
      <title>My requests | LendLoop</title>
      <div className="head">
        <h1>My requests</h1>
      </div>
      {!loans && <p role="status">Loading…</p>}
      {loans?.length === 0 && (
        <p className="notice">
          You have not asked for a tool yet. Find one on the board.
        </p>
      )}
      {selected && (
        <div className="columns">
          <ul className="rows">
            {loans?.map((loan) => (
              <LoanRow
                key={loan._id}
                loan={loan}
                person={`Lent by ${loan.lenderName}`}
                selected={loan._id === selected._id}
                onSelect={() => setSelectedId(loan._id)}
              >
                {canCancel(loan) && (
                  <ActionButton
                    plain
                    label="Cancel request"
                    description={loan.toolName}
                    onAction={() => cancel({ loanId: loan._id })}
                  />
                )}
              </LoanRow>
            ))}
          </ul>
          <ActivityPanel loan={selected} />
        </div>
      )}
    </>
  );
}
