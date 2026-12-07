import { afterEach, describe, expect, it } from "vitest";
import { hashPassword, passwordProblem, verifyPassword } from "./passwords";

const ORIGINAL = process.env.AUTH_SECRET;

describe("passwords", () => {
  afterEach(() => {
    process.env.AUTH_SECRET = ORIGINAL;
  });

  it("stores a scrypt hash and rejects the wrong password", async () => {
    process.env.AUTH_SECRET = "test-secret-that-is-long-enough";
    const hash = await hashPassword("correct-horse");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct-horse", hash)).toBe(true);
    expect(await verifyPassword("wrong-horse-1", hash)).toBe(false);
    expect(passwordProblem("short")).toBeTruthy();
    expect(passwordProblem("long-enough-password")).toBeNull();
  });
});
