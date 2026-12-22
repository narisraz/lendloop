import type { Message } from "../application/use-cases/compose-message.use-case";
import { sign } from "./signature";

/** Hands a message to n8n. Returns whether n8n accepted it. */
export async function postToN8n(
  url: string,
  secret: string,
  message: Message,
): Promise<boolean> {
  try {
    const body = JSON.stringify(message);
    const timestamp = String(Date.now());
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-timestamp": timestamp,
        "x-lendloop-signature": await sign(secret, timestamp, body),
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`n8n answered ${response.status}`);
    return true;
  } catch (error) {
    // The key identifies the event without logging anyone's details.
    console.error(`Delivery failed for ${message.key}`, String(error));
    return false;
  }
}
