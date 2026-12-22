import type { DomainEvent } from "../../../shared/domain/domain-event";

export class ToolRemovedEvent implements DomainEvent {
  readonly name = "catalog.tool-removed";

  constructor(readonly toolId: string) {}
}
