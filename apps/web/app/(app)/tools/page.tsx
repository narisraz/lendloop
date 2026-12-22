"use client";

import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { FormDialog } from "@/components/Dialog";
import { ToolForm } from "@/components/ToolForm";
import { ToolPicture } from "@/components/ToolPicture";
import { api } from "@convex/_generated/api";
import {
  CATEGORIES,
  CONDITIONS,
  formatDay,
  today,
  type Category,
} from "@/lib/format";

type Tool = FunctionReturnType<typeof api.catalog.list>[number];

function availability(tool: Tool): string {
  if (!tool.dueBack) return "Available";
  return tool.dueBack < today()
    ? `Late, due ${formatDay(tool.dueBack)}`
    : `Back on ${formatDay(tool.dueBack)}`;
}

function RequestForm({
  tool,
  onClose,
  onSent,
}: {
  tool: Tool;
  onClose: () => void;
  onSent: () => void;
}) {
  const request = useMutation(api.lending.request);
  const [start, setStart] = useState(today());
  return (
    <FormDialog
      title={`Borrow: ${tool.name}`}
      submitLabel="Send request"
      onClose={onClose}
      onSubmit={async (data) => {
        await request({
          toolId: tool._id,
          startDate: String(data.get("start")),
          endDate: String(data.get("end")),
        });
        onSent();
      }}
    >
      <p>{tool.ownerName} will approve or decline your request.</p>
      <div className="pair">
        <label>
          First day
          <input
            type="date"
            name="start"
            required
            min={today()}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          Last day
          <input
            type="date"
            name="end"
            required
            min={start}
            defaultValue={start}
          />
        </label>
      </div>
    </FormDialog>
  );
}

export default function ToolsPage() {
  const [category, setCategory] = useState<Category | undefined>();
  const [listing, setListing] = useState(false);
  const [wanted, setWanted] = useState<Tool | null>(null);
  const [message, setMessage] = useState("");
  const tools = useQuery(api.catalog.list, { today: today(), category });
  const create = useMutation(api.catalog.create);

  return (
    <>
      <title>Tools | LendLoop</title>
      <div className="head">
        <h1>Tools on the board</h1>
        <button className="button yellow" onClick={() => setListing(true)}>
          List a tool
        </button>
      </div>
      <div className="chips" role="group" aria-label="Filter by category">
        <button aria-pressed={!category} onClick={() => setCategory(undefined)}>
          All
        </button>
        {(Object.keys(CATEGORIES) as Category[]).map((key) => (
          <button
            key={key}
            aria-pressed={category === key}
            onClick={() => setCategory(key)}
          >
            {CATEGORIES[key]}
          </button>
        ))}
      </div>
      <p className="message" role="status">
        {tools ? message : "Loading…"}
      </p>
      {tools?.length === 0 && (
        <p className="notice">No tool here yet. List one to get started.</p>
      )}
      <ul className="tools">
        {tools?.map((tool) => (
          <li key={tool._id}>
            <ToolPicture category={tool.category} out={!!tool.dueBack} />
            <h2>{tool.name}</h2>
            <p>
              {CATEGORIES[tool.category]},{" "}
              {CONDITIONS[tool.condition].toLowerCase()}
            </p>
            <p className="owner">
              {tool.mine ? "Your tool" : `Lent by ${tool.ownerName}`}
              {tool.trustedLender && (
                <span className="badge">Trusted Lender</span>
              )}
            </p>
            {tool.description && <p>{tool.description}</p>}
            <p className="state">{availability(tool)}</p>
            {!tool.mine && (
              <button
                className="button plain"
                aria-label={`Ask to borrow: ${tool.name}`}
                onClick={() => setWanted(tool)}
              >
                Ask to borrow
              </button>
            )}
          </li>
        ))}
      </ul>
      {listing && (
        <ToolForm
          onClose={() => setListing(false)}
          onSave={async (input) => {
            await create(input);
            setMessage(`${input.name} is on the board.`);
          }}
        />
      )}
      {wanted && (
        <RequestForm
          tool={wanted}
          onClose={() => setWanted(null)}
          onSent={() =>
            setMessage(
              `Request sent to ${wanted.ownerName}. Follow it in My requests.`,
            )
          }
        />
      )}
    </>
  );
}
