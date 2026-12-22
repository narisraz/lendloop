import { expect, test } from "vitest";
import {
  actor,
  RecordingPublisher,
  refusal,
} from "../../../../testing/recording-publisher";
import { InMemoryToolRepository } from "../../testing/in-memory-tool.repository";
import { EditToolUseCase } from "./edit-tool.use-case";
import { ListToolUseCase } from "./list-tool.use-case";
import { RemoveAnyToolUseCase } from "./remove-any-tool.use-case";
import { RemoveOwnToolUseCase } from "./remove-own-tool.use-case";

const lea = actor("lea");
const tom = actor("tom");
const ada = actor("ada", true);
const drill = {
  name: " Cordless drill ",
  category: "power_tools" as const,
  condition: "good" as const,
  description: "",
};

async function world(onLoan = false) {
  const tools = new InMemoryToolRepository();
  const events = new RecordingPublisher();
  const loans = { hasApproved: async () => onLoan };
  const id = await new ListToolUseCase(tools).execute(lea, drill);
  return {
    tools,
    events,
    id,
    edit: new EditToolUseCase(tools),
    removeOwn: new RemoveOwnToolUseCase(tools, loans, events),
    removeAny: new RemoveAnyToolUseCase(tools, events),
  };
}

test("the name is trimmed, and only the owner edits", async () => {
  const { tools, id, edit } = await world();
  expect((await tools.findById(id))?.details.name).toBe("Cordless drill");
  await expect(edit.execute(tom, id, drill)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  await expect(
    edit.execute(lea, id, { ...drill, name: "x" }),
  ).rejects.toMatchObject(refusal("INVALID"));
});

test("a removed tool is announced, then cannot be found", async () => {
  const { events, id, removeOwn } = await world();
  await removeOwn.execute(lea, id);
  expect(events.published).toMatchObject([
    { name: "catalog.tool-removed", toolId: id },
  ]);
  await expect(removeOwn.execute(lea, id)).rejects.toMatchObject(
    refusal("NOT_FOUND"),
  );
});

test("a tool on loan stays for its owner, an admin still removes it", async () => {
  const { events, id, removeOwn, removeAny } = await world(true);
  await expect(removeOwn.execute(lea, id)).rejects.toMatchObject(
    refusal("CONFLICT"),
  );
  await expect(removeAny.execute(lea, id)).rejects.toMatchObject(
    refusal("FORBIDDEN"),
  );
  expect(events.published).toEqual([]);
  await removeAny.execute(ada, id);
  expect(events.names).toEqual(["catalog.tool-removed"]);
});
