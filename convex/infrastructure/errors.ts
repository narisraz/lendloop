import { ConvexError } from "convex/values";
import { DomainError, type ErrorCode } from "../domain/errors";

export function fail(code: ErrorCode, message: string): never {
  throw new ConvexError({ code, message });
}

/** Convex hides every error from the client, except a ConvexError. */
export async function translateErrors<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof DomainError) fail(error.code, error.message);
    throw error;
  }
}
