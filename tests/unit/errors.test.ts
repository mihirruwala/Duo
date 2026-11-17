import { describe, expect, it } from "vitest";
import { friendlyError, isNetworkError } from "@/shared/errors";

describe("friendlyError", () => {
  it("says the server can't be reached when the request never got an answer", () => {
    for (const e of [
      { name: "AuthRetryableFetchError", message: "{}", status: 0 },
      { message: "TypeError: Failed to fetch" },
      { message: "fetch failed" },
      { message: "Load failed" },
    ]) {
      expect(isNetworkError(e)).toBe(true);
      expect(friendlyError(e)).toMatch(/Can't reach DUO/);
    }
  });

  it("keeps real answers as they were", () => {
    expect(friendlyError({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe("Wrong email or password.");
    expect(friendlyError({ message: "room_full" })).toMatch(/two people/);
    expect(friendlyError({ message: "something odd" })).toBe("Something went wrong. Please try again.");
  });
});
