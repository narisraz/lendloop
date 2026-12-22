import { Tool, type NewTool } from "../domain/tool.entity";
import type { ToolRepository } from "../domain/tool.repository";

export class InMemoryToolRepository implements ToolRepository {
  private readonly tools = new Map<string, Tool>();

  async findById(id: string) {
    return this.tools.get(id) ?? null;
  }

  async add({ ownerId, details }: NewTool) {
    const id = `tool${this.tools.size + 1}`;
    this.tools.set(id, new Tool(id, ownerId, details, false));
    return id;
  }

  async save(tool: Tool) {
    this.tools.set(tool.id, tool);
  }
}
