import type { DomainEvent } from "../domain/domain-event";
import type { DomainEventPublisher } from "./ports/domain-event-publisher";

type Handler = (event: DomainEvent) => Promise<void>;

/** Lets a context react to another one without either knowing the other. */
export class DomainEventBus implements DomainEventPublisher {
  private readonly handlers: Handler[] = [];

  subscribe(handler: Handler): void {
    this.handlers.push(handler);
  }

  async publishAll(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      for (const handler of this.handlers) await handler(event);
    }
  }
}
