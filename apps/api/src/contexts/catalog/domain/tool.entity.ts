import type { Actor } from "../../../shared/domain/actor";
import { assertAdmin } from "../../../shared/domain/actor";
import { AggregateRoot } from "../../../shared/domain/aggregate-root";
import {
  DescriptionTooLongError,
  NotToolOwnerError,
  ToolNameLengthError,
  ToolOnLoanError,
} from "./tool.errors";
import { ToolRemovedEvent } from "./tool.events";

export type Category =
  "power_tools" | "garden" | "kitchen" | "camping" | "home_repair" | "other";
export type Condition = "like_new" | "good" | "worn";

export interface ToolDetails {
  name: string;
  category: Category;
  condition: Condition;
  description: string;
}

export interface NewTool {
  ownerId: string;
  details: ToolDetails;
}

/** Something a neighbor lends. */
export class Tool extends AggregateRoot {
  constructor(
    readonly id: string,
    readonly ownerId: string,
    private _details: ToolDetails,
    private _removed: boolean,
  ) {
    super();
  }

  static list(owner: Actor, details: ToolDetails): NewTool {
    return { ownerId: owner.id, details: checked(details) };
  }

  get details(): ToolDetails {
    return this._details;
  }

  get isRemoved(): boolean {
    return this._removed;
  }

  edit(actor: Actor, details: ToolDetails): void {
    this.assertOwnedBy(actor);
    this._details = checked(details);
  }

  /** The owner first finishes the loans they agreed to. */
  removeByOwner(actor: Actor, hasApprovedLoan: boolean): void {
    this.assertOwnedBy(actor);
    if (hasApprovedLoan) throw new ToolOnLoanError();
    this.remove();
  }

  /** Admins remove any listing. A loan in progress still runs to its end. */
  removeByAdmin(actor: Actor): void {
    assertAdmin(actor);
    this.remove();
  }

  private remove(): void {
    this._removed = true;
    this.record(new ToolRemovedEvent(this.id));
  }

  private assertOwnedBy(actor: Actor): void {
    if (actor.id !== this.ownerId) throw new NotToolOwnerError();
  }
}

/** Trims the text, and refuses what would not fit on the board. */
function checked(details: ToolDetails): ToolDetails {
  const name = details.name.trim();
  const description = details.description.trim();
  if (name.length < 2 || name.length > 60) throw new ToolNameLengthError();
  if (description.length > 300) throw new DescriptionTooLongError();
  return { ...details, name, description };
}
