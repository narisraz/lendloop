import { ConvexError } from "convex/values";
import { DomainError } from "../domain/domain-error";

/** Convex hides every error from the client, except a ConvexError. */
export async function translateErrors<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof DomainError) {
      throw new ConvexError({ code: error.code, message: error.message });
    }
    throw error;
  }
}
