import type { DomainEvent } from "../../domain/domain-event";

/**
 * Subscribers run before `publishAll` returns, in the transaction of the use
 * case that publishes: either all of it is written, or nothing.
 */
export interface DomainEventPublisher {
  publishAll(events: DomainEvent[]): Promise<void>;
}
