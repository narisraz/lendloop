import { ConvexError } from "convex/values";
import type { Doc } from "@/convex/_generated/dataModel";
import { toDay } from "@/convex/lib/dates";

export type Category = Doc<"tools">["category"];
export type Condition = Doc<"tools">["condition"];

export const CATEGORIES: Record<Category, string> = {
  power_tools: "Power tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  home_repair: "Home repair",
  other: "Other",
};

export const CONDITIONS: Record<Condition, string> = {
  like_new: "Like new",
  good: "Good",
  worn: "Worn, but works",
};

/** Loans use UTC days everywhere, so the screens do too. */
export const today = () => toDay(Date.now());

export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatPeriod(startDate: string, endDate: string): string {
  return startDate === endDate
    ? `on ${formatDay(startDate)}`
    : `from ${formatDay(startDate)} to ${formatDay(endDate)}`;
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** The server's own message when it refused, a plain one otherwise. */
export function errorMessage(error: unknown): string {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: string };
    if (data.message) return data.message;
  }
  return "Something went wrong. Check your connection and try again.";
}
