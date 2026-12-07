import { describe, expect, it } from "vitest";
import { centsToInput, formatMoney, parseDollars } from "./money";

describe("money", () => {
  it("parses dollars into cents and rejects junk", () => {
    expect(parseDollars("300000")).toEqual({ ok: true, cents: 30_000_000 });
    expect(parseDollars("$8,200.50")).toEqual({ ok: true, cents: 820_050 });
    expect(parseDollars("0")).toEqual({ ok: true, cents: 0 });
    expect(parseDollars("")).toEqual({ ok: false });
    expect(parseDollars("-5")).toEqual({ ok: false });
    expect(parseDollars("12.345")).toEqual({ ok: false });
    expect(centsToInput(30_000_000)).toBe("300000");
    expect(centsToInput(820_050)).toBe("8200.50");
    expect(formatMoney(30_000_000)).toBe("$300,000");
  });
});
