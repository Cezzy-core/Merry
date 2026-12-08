import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";

const groupId = "00000000-0000-4000-8000-000000000001";
const people = [
  "00000000-0000-4000-8000-000000000011",
  "00000000-0000-4000-8000-000000000012",
  "00000000-0000-4000-8000-000000000013",
];
let database: PGlite;

async function seedGroup() {
  await database.query(
    `insert into public.secret_santa_groups
      (id,name,host_name,host_email,management_token_hash,joining_open)
      values ($1,'Test group','Host','host@example.com','hashed-management-token',false)`,
    [groupId],
  );
  for (const [index, id] of people.entries()) {
    await database.query(
      `insert into public.secret_santa_participants
        (id,group_id,name,email,access_token_hash)
        values ($1,$2,$3,$4,$5)`,
      [id, groupId, `Person ${index + 1}`, `person${index + 1}@example.com`, `hashed-${index + 1}`],
    );
  }
}

describe("database draw transaction and access controls", () => {
  beforeAll(async () => {
    database = new PGlite();
    await database.exec("create role anon; create role authenticated; create role service_role bypassrls;");
    const schema = (await readFile(fileURLToPath(new URL("../supabase/schema.sql", import.meta.url)), "utf8"))
      .replace("create extension if not exists pgcrypto;", "");
    await database.exec(schema);
  });

  afterAll(async () => {
    await database.close();
  });

  it("permits one complete draw, closes joining, and rejects a second draw", async () => {
    await seedGroup();
    const pairs = [
      { giver_id: people[0], recipient_id: people[1] },
      { giver_id: people[1], recipient_id: people[2] },
      { giver_id: people[2], recipient_id: people[0] },
    ];
    const tokenHashes = people.map((participant_id, index) => ({
      participant_id,
      access_token_hash: `new-hash-${index}`,
    }));

    await database.query(
      "select public.complete_secret_santa_draw($1, $2::jsonb, $3::jsonb)",
      [groupId, JSON.stringify(pairs), JSON.stringify(tokenHashes)],
    );
    const assignments = await database.query<{ giver_id: string; recipient_id: string }>(
      "select giver_id, recipient_id from public.secret_santa_assignments where group_id = $1",
      [groupId],
    );
    expect(assignments.rows).toHaveLength(3);
    expect(assignments.rows.every((pair) => pair.giver_id !== pair.recipient_id)).toBe(true);
    expect(new Set(assignments.rows.map((pair) => pair.recipient_id)).size).toBe(3);

    const group = await database.query<{ draw_complete: boolean; joining_open: boolean }>(
      "select draw_complete, joining_open from public.secret_santa_groups where id = $1",
      [groupId],
    );
    expect(group.rows[0]).toEqual({ draw_complete: true, joining_open: false });

    await expect(
      database.query(
        "select public.complete_secret_santa_draw($1, $2::jsonb, $3::jsonb)",
        [groupId, JSON.stringify(pairs), JSON.stringify(tokenHashes)],
      ),
    ).rejects.toThrow("DRAW_ALREADY_COMPLETE");
    const afterSecondAttempt = await database.query(
      "select giver_id from public.secret_santa_assignments where group_id = $1",
      [groupId],
    );
    expect(afterSecondAttempt.rows).toHaveLength(3);
  });

  it("denies public and authenticated roles access to assignment rows", async () => {
    await database.query("delete from public.secret_santa_groups where id = $1", [groupId]);
    await seedGroup();
    await database.exec("set role anon");
    await expect(database.query("select * from public.secret_santa_assignments")).rejects.toThrow();
    await database.exec("reset role");
    await database.exec("set role authenticated");
    await expect(database.query("select * from public.secret_santa_assignments")).rejects.toThrow();
    await database.exec("reset role");
  });

  it("rotates a participant token under the same group lock used by a draw", async () => {
    await database.query("delete from public.secret_santa_groups where id = $1", [groupId]);
    await seedGroup();
    const result = await database.query<{ draw_complete: boolean }>(
      "select public.rotate_secret_santa_participant_token($1, $2, $3) as draw_complete",
      [groupId, people[0], "fresh-private-token-hash"],
    );
    expect(result.rows[0].draw_complete).toBe(false);
    const participant = await database.query<{ access_token_hash: string }>(
      "select access_token_hash from public.secret_santa_participants where id = $1",
      [people[0]],
    );
    expect(participant.rows[0].access_token_hash).toBe("fresh-private-token-hash");
  });

  it("enforces case-insensitive duplicate email protection in the database", async () => {
    await database.query("delete from public.secret_santa_groups where id = $1", [groupId]);
    await seedGroup();
    await expect(database.query(
      `insert into public.secret_santa_participants
        (id,group_id,name,email,access_token_hash)
        values ($1,$2,'Duplicate','PERSON1@EXAMPLE.COM','another-hash')`,
      ["00000000-0000-4000-8000-000000000099", groupId],
    )).rejects.toThrow("secret_santa_participant_email_unique");
  });
});
