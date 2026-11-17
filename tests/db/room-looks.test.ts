import { beforeAll, describe, expect, it } from "vitest";
import { as, asCommit, broadcasts, createTestDb, createUser, type Db } from "./harness";

let db: Db;
let host: string;
let guest: string;
let outsider: string;
let roomId: string;

beforeAll(async () => {
  db = await createTestDb();
  host = await createUser(db, "h@duo.test", "Hana");
  guest = await createUser(db, "g@duo.test", "Gabe");
  outsider = await createUser(db, "o@duo.test", "Otto");
  const [r] = await asCommit(db, host, (q) =>
    q<{ room_id: string; invite_code: string }>("select * from public.create_room('Look')"),
  );
  roomId = r!.room_id;
  await asCommit(db, guest, (q) => q("select * from public.redeem_invite($1)", [r!.invite_code]));
});

const upsert = (user: string, wallpaper: string, accent: string) =>
  asCommit(db, user, (q) =>
    q<{ wallpaper: string; accent: string; updated_by: string }>(
      `insert into public.room_looks (room_id, wallpaper, accent) values ($1, $2, $3)
       on conflict (room_id) do update set wallpaper = excluded.wallpaper, accent = excluded.accent
       returning wallpaper, accent, updated_by`,
      [roomId, wallpaper, accent],
    ),
  );

describe("room looks", () => {
  it("either person sets the look, both read it, and the change is broadcast to the room only", async () => {
    await db.query("delete from realtime.test_broadcasts");
    const [a] = await upsert(host, "dusk", "rose");
    expect(a).toMatchObject({ wallpaper: "dusk", accent: "rose", updated_by: host });
    const [b] = await upsert(guest, "stars", "sky");
    expect(b).toMatchObject({ wallpaper: "stars", accent: "sky", updated_by: guest });
    const seen = await as(db, host, (q) =>
      q<{ wallpaper: string }>("select wallpaper from public.room_looks where room_id = $1", [roomId]),
    );
    expect(seen).toEqual([{ wallpaper: "stars" }]);
    const bc = await broadcasts(db);
    expect(bc.map((x) => x.tbl)).toEqual(["room_looks", "room_looks"]);
    expect(new Set(bc.map((x) => x.topic))).toEqual(new Set([`room:${roomId}`]));
  });

  it("outsiders can't read or change it", async () => {
    expect(await as(db, outsider, (q) => q("select 1 from public.room_looks where room_id = $1", [roomId]))).toHaveLength(0);
    await expect(upsert(outsider, "none", "coral")).rejects.toThrow(/row-level security|permission/);
  });

  it("only well-formed ids are stored, and the server stamps who changed it", async () => {
    await expect(upsert(host, "<script>", "coral")).rejects.toThrow(/check constraint/);
    await expect(upsert(host, "none", "x".repeat(40))).rejects.toThrow(/check constraint/);
    await expect(
      asCommit(db, guest, (q) => q("update public.room_looks set updated_by = $1 where room_id = $2", [host, roomId])),
    ).rejects.toThrow(/permission/);
  });

  it("goes away with the room", async () => {
    await asCommit(db, host, (q) => q("delete from public.rooms where id = $1", [roomId]));
    expect((await db.query("select 1 from public.room_looks where room_id = $1", [roomId])).rows).toHaveLength(0);
  });
});
