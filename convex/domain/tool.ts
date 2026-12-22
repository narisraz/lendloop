import type { Actor } from "./actor";
import { DomainError } from "./errors";

export type Category =
  "power_tools" | "garden" | "kitchen" | "camping" | "home_repair" | "other";
export type Condition = "like_new" | "good" | "worn";

export interface ToolDetails {
  name: string;
  category: Category;
  condition: Condition;
  description: string;
}

export interface Tool extends ToolDetails {
  id: string;
  ownerId: string;
  removed: boolean;
}

/** Trims the text, and refuses what would not fit on the board. */
export function checkDetails(details: ToolDetails): ToolDetails {
  const name = details.name.trim();
  const description = details.description.trim();
  if (name.length < 2 || name.length > 60) {
    throw new DomainError(
      "INVALID",
      "The name must be 2 to 60 characters long.",
    );
  }
  if (description.length > 300) {
    throw new DomainError(
      "INVALID",
      "The description must be 300 characters or less.",
    );
  }
  return { ...details, name, description };
}

export function assertListed(tool: Tool | null): asserts tool is Tool {
  if (!tool || tool.removed) {
    throw new DomainError("NOT_FOUND", "Tool not found.");
  }
}

export function assertOwner(tool: Tool, actor: Actor): void {
  if (tool.ownerId !== actor.id) {
    throw new DomainError("FORBIDDEN", "You can only change your own tools.");
  }
}
