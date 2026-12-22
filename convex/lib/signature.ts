const TOLERANCE_MS = 5 * 60 * 1000;
const encoder = new TextEncoder();

function importKey(secret: string, usage: "sign" | "verify") {
  if (!secret) throw new Error("Missing signing secret");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

/** Signs `<timestamp>.<body>` and returns lowercase hex. */
export async function sign(
  secret: string,
  timestamp: string,
  body: string,
): Promise<string> {
  const key = await importKey(secret, "sign");
  const bytes = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${timestamp}.${body}`),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function verify(
  secret: string,
  timestamp: string | null,
  signature: string | null,
  body: string,
  now: number,
): Promise<boolean> {
  if (!timestamp || !signature) return false;
  if (!/^\d+$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(signature))
    return false;
  if (Math.abs(now - Number(timestamp)) > TOLERANCE_MS) return false;
  const key = await importKey(secret, "verify");
  const bytes = Uint8Array.from(signature.match(/../g)!, (h) =>
    parseInt(h, 16),
  );
  // subtle.verify compares in constant time.
  return crypto.subtle.verify(
    "HMAC",
    key,
    bytes,
    encoder.encode(`${timestamp}.${body}`),
  );
}
