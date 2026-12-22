import type { NewTool, Tool } from "./tool.entity";

export interface ToolRepository {
  /** Removed tools included: past loans still show their name. */
  findById(id: string): Promise<Tool | null>;
  add(tool: NewTool): Promise<string>;
  save(tool: Tool): Promise<void>;
}
