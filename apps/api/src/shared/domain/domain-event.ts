/** A fact, named `<context>.<what-happened>`. */
export interface DomainEvent {
  readonly name: string;
}
