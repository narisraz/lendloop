"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { FormDialog } from "@/components/Dialog";
import { ToolForm } from "@/components/ToolForm";
import { ToolPicture } from "@/components/ToolPicture";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";
import { CATEGORIES, CONDITIONS } from "@/lib/format";

export default function ListingsPage() {
  const tools = useQuery(api.catalog.listMine, {});
  const create = useMutation(api.catalog.create);
  const update = useMutation(api.catalog.update);
  const remove = useMutation(api.catalog.remove);
  const [listing, setListing] = useState(false);
  const [editing, setEditing] = useState<Doc<"tools"> | null>(null);
  const [deleting, setDeleting] = useState<Doc<"tools"> | null>(null);

  return (
    <>
      <title>My listings | LendLoop</title>
      <div className="head">
        <h1>My listings</h1>
        <button className="button yellow" onClick={() => setListing(true)}>
          List a tool
        </button>
      </div>
      {!tools && <p role="status">Loading…</p>}
      {tools?.length === 0 && (
        <p className="notice">You have not listed a tool yet.</p>
      )}
      <ul className="rows">
        {tools?.map((tool) => (
          <li className="row" key={tool._id}>
            <ToolPicture category={tool.category} />
            <div>
              <h2>{tool.name}</h2>
              <p>
                {CATEGORIES[tool.category]},{" "}
                {CONDITIONS[tool.condition].toLowerCase()}
              </p>
              {tool.description && <p>{tool.description}</p>}
            </div>
            <div className="actions">
              <button
                className="button"
                aria-label={`Edit: ${tool.name}`}
                onClick={() => setEditing(tool)}
              >
                Edit
              </button>
              <button
                className="button plain"
                aria-label={`Delete: ${tool.name}`}
                onClick={() => setDeleting(tool)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {listing && (
        <ToolForm onClose={() => setListing(false)} onSave={create} />
      )}
      {editing && (
        <ToolForm
          tool={editing}
          onClose={() => setEditing(null)}
          onSave={(input) => update({ toolId: editing._id, ...input })}
        />
      )}
      {deleting && (
        <FormDialog
          title={`Delete ${deleting.name}?`}
          submitLabel="Delete listing"
          onClose={() => setDeleting(null)}
          onSubmit={() => remove({ toolId: deleting._id })}
        >
          <p>It leaves the board, and its pending requests are declined.</p>
        </FormDialog>
      )}
    </>
  );
}
