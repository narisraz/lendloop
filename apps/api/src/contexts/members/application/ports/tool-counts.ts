/** What `members` needs to know about the tools someone lists. */
export interface ToolCounts {
  ofOwner(memberId: string): Promise<number>;
}
