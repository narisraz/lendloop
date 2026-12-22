import type { LoanEventType } from "../domain/events";
import type { Loan, LoanStatus, NewLoan } from "../domain/loan";
import type { Tool, ToolDetails } from "../domain/tool";

export interface ToolRepository {
  find(id: string): Promise<Tool | null>;
  add(ownerId: string, details: ToolDetails): Promise<string>;
  save(tool: Tool): Promise<void>;
}

export interface LoanRepository {
  find(id: string): Promise<Loan | null>;
  ofTool(toolId: string, status: LoanStatus): Promise<Loan[]>;
  add(loan: NewLoan): Promise<Loan>;
  save(loan: Loan): Promise<void>;
}

export interface UserRepository {
  exists(id: string): Promise<boolean>;
  setTrustedLender(id: string, trusted: boolean): Promise<void>;
}

export interface EventPublisher {
  publish(type: Exclude<LoanEventType, "overdue">, loan: Loan): Promise<void>;
}

export interface Clock {
  today(): string;
}

/**
 * What a use case needs from the outside. One use case must run as one
 * serializable transaction, events included: that is what keeps a tool from
 * being lent twice when two requests are approved at the same moment. Convex
 * mutations give it; another adapter has to give the same guarantee.
 */
export interface Ports {
  tools: ToolRepository;
  loans: LoanRepository;
  users: UserRepository;
  events: EventPublisher;
  clock: Clock;
}
