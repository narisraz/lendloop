"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActionButton } from "@/components/ActionButton";
import { ActivityPanel, LoanRow, type Loan } from "@/components/Loans";
import { api } from "@/convex/_generated/api";
import { today } from "@/lib/format";

export default function IncomingPage() {
  const loans = useQuery(api.loans.listIncoming, {});
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const groups: [string, Loan[]][] = [
    [
      "Waiting for your answer",
      loans?.filter((l) => l.status === "pending") ?? [],
    ],
    ["Approved", loans?.filter((l) => l.status === "approved") ?? []],
    [
      "Past requests",
      loans?.filter((l) => !["pending", "approved"].includes(l.status)) ?? [],
    ],
  ];
  const ordered = groups.flatMap(([, group]) => group);
  const selected =
    ordered.find((loan) => loan._id === selectedId) ?? ordered[0];

  return (
    <>
      <title>Incoming requests | LendLoop</title>
      <div className="head">
        <h1>Incoming requests</h1>
      </div>
      {!loans && <p role="status">Loading…</p>}
      {loans?.length === 0 && (
        <p className="notice">Nobody has asked for your tools yet.</p>
      )}
      {selected && (
        <div className="columns">
          <div>
            {groups
              .filter(([, group]) => group.length > 0)
              .map(([title, group]) => (
                <section key={title}>
                  <h2>{title}</h2>
                  <ul className="rows">
                    {group.map((loan) => {
                      const about = `${loan.toolName}, ${loan.borrowerName}`;
                      const args = { loanId: loan._id };
                      return (
                        <LoanRow
                          key={loan._id}
                          loan={loan}
                          person={loan.borrowerName}
                          selected={loan._id === selected._id}
                          onSelect={() => setSelectedId(loan._id)}
                        >
                          {loan.status === "pending" && (
                            <>
                              <ActionButton
                                label="Approve"
                                description={about}
                                onAction={() => approve(args)}
                              />
                              <ActionButton
                                plain
                                label="Decline"
                                description={about}
                                onAction={() => decline(args)}
                              />
                            </>
                          )}
                          {loan.status === "approved" &&
                            loan.startDate <= today() && (
                              <ActionButton
                                plain
                                label="Mark as returned"
                                description={about}
                                onAction={() => markReturned(args)}
                              />
                            )}
                        </LoanRow>
                      );
                    })}
                  </ul>
                </section>
              ))}
          </div>
          <ActivityPanel loan={selected} />
        </div>
      )}
    </>
  );
}
