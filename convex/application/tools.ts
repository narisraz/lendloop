import { assertAdmin, type Actor } from "../domain/actor";
import { DomainError } from "../domain/errors";
import {
  assertListed,
  assertOwner,
  checkDetails,
  type Tool,
  type ToolDetails,
} from "../domain/tool";
import { declineAll } from "./loans";
import type { Ports } from "./ports";

export function listTool(ports: Ports, actor: Actor, details: ToolDetails) {
  return ports.tools.add(actor.id, checkDetails(details));
}

export async function editTool(
  ports: Ports,
  actor: Actor,
  id: string,
  details: ToolDetails,
) {
  const tool = await ports.tools.find(id);
  assertListed(tool);
  assertOwner(tool, actor);
  await ports.tools.save({ ...tool, ...checkDetails(details) });
}

async function takeDown(ports: Ports, tool: Tool) {
  await ports.tools.save({ ...tool, removed: true });
  await declineAll(ports, await ports.loans.ofTool(tool.id, "pending"));
}

export async function removeOwnTool(ports: Ports, actor: Actor, id: string) {
  const tool = await ports.tools.find(id);
  assertListed(tool);
  assertOwner(tool, actor);
  if ((await ports.loans.ofTool(id, "approved")).length > 0) {
    throw new DomainError(
      "CONFLICT",
      "This tool has an approved loan. Finish it first.",
    );
  }
  await takeDown(ports, tool);
}

/** Admins can take down any listing. A loan in progress still runs to its end. */
export async function removeAnyTool(ports: Ports, actor: Actor, id: string) {
  assertAdmin(actor);
  const tool = await ports.tools.find(id);
  assertListed(tool);
  await takeDown(ports, tool);
}

export async function setTrustedLender(
  ports: Ports,
  actor: Actor,
  userId: string,
  trusted: boolean,
) {
  assertAdmin(actor);
  if (!(await ports.users.exists(userId))) {
    throw new DomainError("NOT_FOUND", "User not found.");
  }
  await ports.users.setTrustedLender(userId, trusted);
}
