"use client";

import type { Doc } from "@/convex/_generated/dataModel";
import {
  CATEGORIES,
  CONDITIONS,
  type Category,
  type Condition,
} from "@/lib/format";
import { FormDialog } from "./Dialog";

export type ToolInput = Pick<
  Doc<"tools">,
  "name" | "category" | "condition" | "description"
>;

export function ToolForm({
  tool,
  onSave,
  onClose,
}: {
  tool?: ToolInput;
  onSave: (input: ToolInput) => Promise<unknown>;
  onClose: () => void;
}) {
  return (
    <FormDialog
      title={tool ? "Edit listing" : "List a tool"}
      submitLabel={tool ? "Save changes" : "List tool"}
      onClose={onClose}
      onSubmit={(data) =>
        onSave({
          name: String(data.get("name")),
          category: data.get("category") as Category,
          condition: data.get("condition") as Condition,
          description: String(data.get("description")),
        })
      }
    >
      <label>
        Name
        <input
          name="name"
          required
          minLength={2}
          maxLength={60}
          defaultValue={tool?.name}
        />
      </label>
      <div className="pair">
        <label>
          Category
          <select name="category" defaultValue={tool?.category}>
            {Object.entries(CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Condition
          <select name="condition" defaultValue={tool?.condition ?? "good"}>
            {Object.entries(CONDITIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Short description
        <textarea
          name="description"
          rows={3}
          maxLength={300}
          defaultValue={tool?.description}
        />
      </label>
    </FormDialog>
  );
}
