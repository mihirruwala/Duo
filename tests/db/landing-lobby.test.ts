import { beforeAll, describe, expect, it } from "vitest";
import { as, asCommit, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let roomId: string;

beforeAll(async () => {
  db = await createTestDb();
  const host = await createUser(db, "h@duo.test", "Hana");
  const [r] = await asCommit(db, host, (q) => q<{ room_id: string }>("select * from public.create_room('Private')"));
  roomId = r!.room_id;
  await db.query("insert into realtime.messages (topic, extension, event) values ('landing:lobby', 'broadcast', 'move')");
  await db.query("insert into realtime.messages (topic, extension, event) values ($1, 'broadcast', 'typing')", [
    `room:${roomId}`,
  ]);
});

const send = (topic: string, extension = "broadcast") =>
  as(db, null, (q) => q("insert into realtime.messages (topic, extension, event) values ($1, $2, 'move')", [topic, extension]), {
    topic,
  });

describe("landing lobby (anonymous visitors)", () => {
  it("anyone can send and receive on the lobby topic", async () => {
    await expect(send("landing:lobby")).resolves.toBeDefined();
    await expect(send("landing:lobby", "presence")).resolves.toBeDefined();
    const rows = await as(db, null, (q) => q("select topic from realtime.messages"), { topic: "landing:lobby" });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.topic === "landing:lobby")).toBe(true);
  });

  it("but nothing else: not room topics, not look-alike topics, not postgres changes", async () => {
    await expect(send(`room:${roomId}`)).rejects.toThrow(/row-level security/);
    await expect(send("landing:lobby2")).rejects.toThrow(/row-level security/);
    await expect(send("landing:lobby", "postgres_changes")).rejects.toThrow(/row-level security/);
    expect(await as(db, null, (q) => q("select 1 from realtime.messages"), { topic: `room:${roomId}` })).toHaveLength(0);
  });
});
