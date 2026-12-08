import { describe, expect, it } from "vitest";
import { makeDraw } from "@/lib/security";

describe("Secret Santa draw", () => {
  it("creates a complete no-self draw for every group size from 3 through 100", () => {
    for (let size = 3; size <= 100; size += 1) {
      const participants = Array.from({ length: size }, (_, index) => ({ id: `person-${index}` }));
      const assignments = makeDraw(participants);
      const recipients = assignments.map((pair) => pair.recipient_id);

      expect(assignments).toHaveLength(size);
      expect(new Set(assignments.map((pair) => pair.giver_id)).size).toBe(size);
      expect(new Set(recipients).size).toBe(size);
      expect(assignments.every((pair) => pair.giver_id !== pair.recipient_id)).toBe(true);
      expect(new Set(recipients)).toEqual(new Set(participants.map((person) => person.id)));
    }
  });

  it("rejects groups outside the supported participant range and duplicate IDs", () => {
    expect(() => makeDraw([{ id: "one" }, { id: "two" }])).toThrow("at least 3");
    expect(() => makeDraw(Array.from({ length: 101 }, (_, index) => ({ id: `${index}` })))).toThrow("at most 100");
    expect(() => makeDraw([{ id: "same" }, { id: "same" }, { id: "third" }])).toThrow("could not be verified");
  });
});
