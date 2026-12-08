import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTables = {
  participants: [
    { id: "alice", group_id: "group", name: "Alice", email: "alice@example.com", wishlist: "A book", access_token_hash: "" },
    { id: "bob", group_id: "group", name: "Bob", email: "bob@example.com", wishlist: "Tea", access_token_hash: "" },
  ],
  assignments: [
    { group_id: "group", giver_id: "alice", recipient_id: "bob" },
    { group_id: "group", giver_id: "bob", recipient_id: "alice" },
  ],
};

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase", () => ({
  supabaseAdmin: () => ({
    from(table: string) {
      const filters: Record<string, unknown> = {};
      const query = {
        select() { return query; },
        eq(column: string, value: unknown) { filters[column] = value; return query; },
        async maybeSingle() {
          if (table === "secret_santa_participants") {
            const participant = mockTables.participants.find((row) =>
              Object.entries(filters).every(([key, value]) => row[key as keyof typeof row] === value),
            );
            return { data: participant ?? null, error: null };
          }
          if (table === "secret_santa_groups") {
            return {
              data: { name: "Friends", spending_limit: 25, currency: "USD", draw_date: null, draw_complete: true, message: null },
              error: null,
            };
          }
          if (table === "secret_santa_assignments") {
            const assignment = mockTables.assignments.find((row) =>
              Object.entries(filters).every(([key, value]) => row[key as keyof typeof row] === value),
            );
            return { data: assignment ?? null, error: null };
          }
          return { data: null, error: null };
        },
      };
      return query;
    },
  }),
}));

import { getParticipantByToken, hostParticipantView } from "@/lib/groups";
import { hashToken } from "@/lib/security";

describe("assignment privacy boundaries", () => {
  beforeEach(() => {
    mockTables.participants[0].access_token_hash = hashToken("alice-private-token");
    mockTables.participants[1].access_token_hash = hashToken("bob-private-token");
  });

  it("returns only the assignment belonging to the presented participant token", async () => {
    const alicePage = await getParticipantByToken("alice-private-token");
    expect(alicePage?.recipient).toEqual({ name: "Bob", wishlist: "Tea" });
    expect(alicePage?.participant.name).toBe("Alice");
    expect(JSON.stringify(alicePage)).not.toContain("recipient_id");
    expect(JSON.stringify(alicePage)).not.toContain("access_token_hash");

    const bobPage = await getParticipantByToken("bob-private-token");
    expect(bobPage?.recipient).toEqual({ name: "Alice", wishlist: "A book" });
    expect(bobPage?.participant.name).toBe("Bob");
    expect(JSON.stringify(bobPage)).not.toContain("bob@example.com");
  });

  it("does not return an assignment to an invalid token", async () => {
    expect(await getParticipantByToken("not-a-private-token")).toBeNull();
  });

  it("projects host participant rows without any assignment or access-token fields", () => {
    const row = {
      id: "alice",
      name: "Alice",
      email: "alice@example.com",
      created_at: "2026-01-01T00:00:00Z",
      access_token_hash: "private-hash",
      recipient_id: "bob",
      assignment: { name: "Bob" },
    };
    const hostRows = hostParticipantView([row]);
    expect(hostRows).toEqual([{
      id: "alice",
      name: "Alice",
      email: "alice@example.com",
      created_at: "2026-01-01T00:00:00Z",
    }]);
    expect(JSON.stringify(hostRows)).not.toContain("wishlist");
  });
});
