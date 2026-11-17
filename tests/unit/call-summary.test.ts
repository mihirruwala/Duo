import { describe, expect, it } from "vitest";
import { beginCallSummary, callSummaryLine, countInCall } from "@/features/call/call-summary";

describe("after-call summary", () => {
  it("says nothing for very short calls, then counts minutes, photos, drawings and reactions", () => {
    beginCallSummary();
    const t0 = Date.now();
    expect(callSummaryLine(t0 + 10_000)).toBeNull();
    expect(callSummaryLine(t0 + 60_000)).toBe("1 minute together");
    countInCall("photos");
    countInCall("drawings");
    countInCall("drawings");
    countInCall("reactions");
    expect(callSummaryLine(t0 + 52 * 60_000)).toBe("52 minutes together · 1 photo · 2 drawings · 1 reaction");
    expect(callSummaryLine(t0 + 125 * 60_000)).toMatch(/^2 h 5 min together/);
  });

  it("a new call starts from zero", () => {
    countInCall("photos");
    beginCallSummary();
    expect(callSummaryLine(Date.now() + 120_000)).toBe("2 minutes together");
  });
});
