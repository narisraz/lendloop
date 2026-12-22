"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActionButton } from "@/components/ActionButton";
import { activityText, LoanState } from "@/components/Loans";
import { useMe } from "@/components/Session";
import { api } from "@convex/_generated/api";
import { CATEGORIES, formatDay, today } from "@/lib/format";

const Badge = () => <span className="badge">Trusted Lender</span>;

function Loans() {
  const loans = useQuery(api.lending.listAll, {});
  if (!loans) return <p role="status">Loading…</p>;
  if (loans.length === 0) return <p className="notice">No loan yet.</p>;
  return (
    <table>
      <thead>
        <tr>
          <th>Tool</th>
          <th>Lender</th>
          <th>Borrower</th>
          <th>Dates</th>
          <th>Status</th>
          <th>Last automation</th>
        </tr>
      </thead>
      <tbody>
        {loans.map((loan) => (
          <tr key={loan._id}>
            <th scope="row">{loan.toolName}</th>
            <td>
              {loan.lenderName}
              {loan.lenderTrusted && <Badge />}
            </td>
            <td>{loan.borrowerName}</td>
            <td>
              {formatDay(loan.startDate)} – {formatDay(loan.endDate)}
            </td>
            <td>
              <LoanState loan={loan} />
            </td>
            <td>
              {loan.activity[0] ? activityText(loan, loan.activity[0]) : "None"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Listings() {
  const tools = useQuery(api.catalog.list, { today: today() });
  const remove = useMutation(api.catalog.removeAsAdmin);
  if (!tools) return <p role="status">Loading…</p>;
  if (tools.length === 0) return <p className="notice">No listing yet.</p>;
  return (
    <table>
      <thead>
        <tr>
          <th>Tool</th>
          <th>Category</th>
          <th>Lender</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {tools.map((tool) => (
          <tr key={tool._id}>
            <th scope="row">{tool.name}</th>
            <td>{CATEGORIES[tool.category]}</td>
            <td>
              {tool.ownerName}
              {tool.trustedLender && <Badge />}
            </td>
            <td>
              <ActionButton
                plain
                label="Remove listing"
                description={tool.name}
                onAction={() => remove({ toolId: tool._id })}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Lenders() {
  const lenders = useQuery(api.members.listLenders, {});
  const setTrusted = useMutation(api.members.setTrustedLender);
  if (!lenders) return <p role="status">Loading…</p>;
  if (lenders.length === 0) return <p className="notice">No lender yet.</p>;
  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Tools listed</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {lenders.map((lender) => (
          <tr key={lender._id}>
            <th scope="row">
              {lender.name}
              {lender.trustedLender && <Badge />}
            </th>
            <td>{lender.toolCount}</td>
            <td>
              <ActionButton
                plain
                label={
                  lender.trustedLender
                    ? "Remove trusted status"
                    : "Mark as Trusted Lender"
                }
                description={lender.name}
                onAction={() =>
                  setTrusted({
                    userId: lender._id,
                    trusted: !lender.trustedLender,
                  })
                }
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const VIEWS = { Loans, Listings, Lenders };

export default function AdminPage() {
  const me = useMe();
  const [view, setView] = useState<keyof typeof VIEWS>("Loans");
  // The server refuses these queries to anyone else: this only avoids asking.
  if (me.role !== "admin") return <h1>This page is for admins</h1>;
  const View = VIEWS[view];
  return (
    <>
      <title>Admin | LendLoop</title>
      <div className="head">
        <h1>Admin</h1>
      </div>
      <div className="chips" role="group" aria-label="Choose a list">
        {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((key) => (
          <button
            key={key}
            aria-pressed={view === key}
            onClick={() => setView(key)}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="scroll" role="region" aria-label={view} tabIndex={0}>
        <View />
      </div>
    </>
  );
}
