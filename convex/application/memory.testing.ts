import type { LoanEventType } from "../domain/events";
import type { Loan } from "../domain/loan";
import type { Tool } from "../domain/tool";
import type { Ports } from "./ports";

/** The ports without a database: proof that the use cases need no Convex. */
export function memoryPorts(today: string) {
  const tools = new Map<string, Tool>();
  const loans = new Map<string, Loan>();
  const trusted = new Map<string, boolean>();
  const published: { type: LoanEventType; loanId: string }[] = [];
  let next = 1;
  const ports: Ports = {
    tools: {
      find: async (id) => tools.get(id) ?? null,
      add: async (ownerId, details) => {
        const id = `tool${next++}`;
        tools.set(id, { id, ownerId, removed: false, ...details });
        return id;
      },
      save: async (tool) => void tools.set(tool.id, tool),
    },
    loans: {
      find: async (id) => loans.get(id) ?? null,
      ofTool: async (toolId, status) =>
        [...loans.values()].filter(
          (loan) => loan.toolId === toolId && loan.status === status,
        ),
      add: async (loan) => {
        const added = { id: `loan${next++}`, ...loan };
        loans.set(added.id, added);
        return added;
      },
      save: async (loan) => void loans.set(loan.id, loan),
    },
    users: {
      exists: async (id) => trusted.has(id),
      setTrustedLender: async (id, value) => void trusted.set(id, value),
    },
    events: {
      publish: async (type, loan) =>
        void published.push({ type, loanId: loan.id }),
    },
    clock: { today: () => today },
  };
  return { ports, tools, loans, trusted, published };
}
