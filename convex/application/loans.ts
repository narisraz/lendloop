import type { Actor } from "../domain/actor";
import { DomainError } from "../domain/errors";
import * as loan from "../domain/loan";
import type { Period } from "../domain/period";
import { assertListed } from "../domain/tool";
import type { Ports } from "./ports";

async function findLoan(ports: Ports, id: string): Promise<loan.Loan> {
  const found = await ports.loans.find(id);
  if (!found) throw new DomainError("NOT_FOUND", "Request not found.");
  return found;
}

export async function requestLoan(
  ports: Ports,
  borrower: Actor,
  { toolId, ...period }: { toolId: string } & Period,
): Promise<string> {
  const tool = await ports.tools.find(toolId);
  assertListed(tool);
  const [approved, pending] = await Promise.all([
    ports.loans.ofTool(toolId, "approved"),
    ports.loans.ofTool(toolId, "pending"),
  ]);
  const today = ports.clock.today();
  const added = await ports.loans.add(
    loan.requestLoan({ tool, borrower, period, approved, pending, today }),
  );
  await ports.events.publish("requested", added);
  return added.id;
}

/** Declines requests that nobody can answer any more. */
export async function declineAll(
  ports: Ports,
  requests: loan.Loan[],
): Promise<void> {
  for (const request of requests) {
    const declined = loan.declineAutomatically(request);
    await ports.loans.save(declined);
    await ports.events.publish("declined", declined);
  }
}

export async function approveLoan(ports: Ports, actor: Actor, id: string) {
  const request = await findLoan(ports, id);
  const approved = loan.approve(
    request,
    actor,
    await ports.loans.ofTool(request.toolId, "approved"),
    ports.clock.today(),
  );
  await ports.loans.save(approved);
  await ports.events.publish("approved", approved);
  const pending = await ports.loans.ofTool(request.toolId, "pending");
  await declineAll(ports, loan.competing(approved, pending));
}

export async function declineLoan(ports: Ports, actor: Actor, id: string) {
  const declined = loan.decline(await findLoan(ports, id), actor);
  await ports.loans.save(declined);
  await ports.events.publish("declined", declined);
}

export async function cancelLoan(ports: Ports, actor: Actor, id: string) {
  const cancelled = loan.cancel(
    await findLoan(ports, id),
    actor,
    ports.clock.today(),
  );
  await ports.loans.save(cancelled);
  await ports.events.publish("cancelled", cancelled);
}

export async function returnTool(ports: Ports, actor: Actor, id: string) {
  const returned = loan.markReturned(
    await findLoan(ports, id),
    actor,
    ports.clock.today(),
  );
  await ports.loans.save(returned);
  await ports.events.publish("returned", returned);
}
