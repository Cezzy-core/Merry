import { describe, expect, it } from "vitest";
import { createGroupSchema, joinGroupSchema } from "@/lib/validation";

describe("server input validation", () => {
  it("trims required text, normalizes emails, and accepts a future draw date", () => {
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const result = createGroupSchema.parse({
      name: "  Cozy Crew  ",
      hostName: "  Holly  ",
      hostEmail: "  HOLLY@example.com ",
      spendingLimit: "25.50",
      currency: "usd",
      drawDate: tomorrow,
      message: "  ",
      hostParticipates: true,
    });

    expect(result.name).toBe("Cozy Crew");
    expect(result.hostName).toBe("Holly");
    expect(result.hostEmail).toBe("holly@example.com");
    expect(result.spendingLimit).toBe(25.5);
    expect(result.message).toBeNull();
  });

  it("rejects malformed or past dates, zero limits, invalid emails, and overlong wishlists", () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(() => createGroupSchema.parse({
      name: "Group", hostName: "Host", hostEmail: "host@example.com",
      spendingLimit: "0", currency: "USD", drawDate: today,
    })).toThrow();
    expect(() => createGroupSchema.parse({
      name: "Group", hostName: "Host", hostEmail: "not-an-email",
    })).toThrow();
    expect(() => joinGroupSchema.parse({
      name: "Friend", email: "friend@example.com", wishlist: "x".repeat(501),
    })).toThrow();
    expect(() => createGroupSchema.parse({
      name: "Group", hostName: "Host", hostEmail: "host@example.com",
      drawDate: "2027-02-31",
    })).toThrow();
  });
});
