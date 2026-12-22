import { describe, expect, test } from "vitest";
import { sign, verify } from "./signature";

describe("signature", () => {
  const now = 1_800_000_000_000;
  const at = String(now);

  // Computed with `openssl dgst -sha256 -hmac secret`: both sides of the
  // integration rely on this exact format.
  test("matches a signature made by another tool @E5.1-4", async () => {
    expect(await sign("secret", "1800000000000", '{"a":1}')).toBe(
      "858f9ad59cd3f24b0f5c3e7332e43eb554d32e10776c0cf8d73e6d3a428a678b",
    );
  });

  test("refuses a changed body, secret, time or format @E5.2-4", async () => {
    const good = await sign("secret", at, "body");
    expect(await verify("secret", at, good, "body", now)).toBe(true);
    expect(await verify("secret", at, good, "other", now)).toBe(false);
    expect(await verify("wrong", at, good, "body", now)).toBe(false);
    expect(await verify("secret", String(now + 1), good, "body", now)).toBe(
      false,
    );
    expect(await verify("secret", at, "nothex", "body", now)).toBe(false);
    expect(await verify("secret", null, null, "body", now)).toBe(false);
  });

  test("refuses a call older than five minutes @E5.2-4", async () => {
    const good = await sign("secret", at, "body");
    expect(await verify("secret", at, good, "body", now + 299_000)).toBe(true);
    expect(await verify("secret", at, good, "body", now + 301_000)).toBe(false);
  });

  test("never works without a secret @E5.2-4", async () => {
    await expect(sign("", at, "body")).rejects.toThrow(
      "Missing signing secret",
    );
  });
});
