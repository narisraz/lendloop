/** What `catalog` needs to know about the loans of a tool. */
export interface ToolLoans {
  hasApproved(toolId: string): Promise<boolean>;
  /** The day the tool is due back, or null when it is free that day. */
  dueBack(toolId: string, day: string): Promise<string | null>;
}
