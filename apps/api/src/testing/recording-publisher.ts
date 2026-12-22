import type { DomainEventPublisher } from "../shared/application/ports/domain-event-publisher";
import type { DomainEvent } from "../shared/domain/domain-event";

export class RecordingPublisher implements DomainEventPublisher {
  readonly published: DomainEvent[] = [];

  async publishAll(events: DomainEvent[]) {
    this.published.push(...events);
  }

  get names(): string[] {
    return this.published.map((event) => event.name);
  }
}

export const actor = (id: string, isAdmin = false) => ({ id, isAdmin });
export const refusal = (code: string) => ({ code });
