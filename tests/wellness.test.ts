import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { ZodError } from "zod";
import { issueInvitation } from "../src/server/identity/invitations";
import { POST as register } from "../src/app/api/auth/[...all]/route";
import { GET, POST } from "../src/app/api/wellness/route";
import { POST as sync } from "../src/app/api/wellness/sync/route";
import {
  readWellness,
  writeWellness,
  syncWellness,
} from "../src/server/wellness";
import { closeRecords } from "../src/server/records/db";

const date = "2024-02-29";
const settings = { age: 35, sex: "F", kg: 63.5, cm: 170, pal: 1.6 };
const fake = "a".repeat(43);
function upload(data: unknown, token = fake) {
  return sync(
    new Request("https://app.example/api/wellness/sync", {
      method: "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: JSON.stringify(data),
    }),
  );
}

test("valida fechas civiles, límites y claves antes de acceder a la base", async () => {
  for (const invalid of ["2025-02-29", "0000-01-01", "2024-2-9", null]) {
    await assert.rejects(readWellness("a", invalid), ZodError);
    await assert.rejects(
      writeWellness("a", { kind: "daily", date: invalid, daily: { steps: 1 } }),
      ZodError,
    );
    await assert.rejects(
      syncWellness(fake, { date: invalid, steps: 1 }),
      ZodError,
    );
  }
  for (const fields of [
    { age: 18 },
    { age: 79 },
    { age: 21.5 },
    { kg: 301 },
    { cm: 119 },
    { pal: 2.6 },
    { sex: "X" },
    { userId: "b" },
  ])
    await assert.rejects(
      writeWellness("a", {
        kind: "settings",
        settings: { ...settings, ...fields },
      }),
      ZodError,
    );
  for (const patch of [
    {},
    { steps: -1 },
    { steps: 200001 },
    { steps: 0.5 },
    { steps: "2" },
    { sleepMinutes: 1441 },
    { sleepMinutes: 1.5 },
    { activeKcal: 20001 },
    { steps: 1, userId: "b" },
    { settings },
    { kind: "connect" },
  ]) {
    assert.equal((await upload({ date, ...patch })).status, 400);
    await assert.rejects(
      writeWellness("a", { kind: "daily", date, daily: patch }),
      ZodError,
    );
  }
  assert.equal((await upload({ date, steps: null })).status, 400);
  assert.equal((await upload({ date, steps: 1 }, "bad")).status, 401);
  assert.equal((await upload({ date, steps: "x".repeat(4096) })).status, 413);
});

test(
  "sesiones, datos aislados, rotación, concurrencia, cuota y revocación",
  { skip: !process.env.APP_TEST_DATABASE_URL },
  async (t) => {
    const url = new URL(process.env.APP_TEST_DATABASE_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.search, "");
    const schema = "test_wellness_" + randomBytes(8).toString("hex");
    url.searchParams.set("search_path", schema);
    const db = postgres(url.href, { onnotice: () => {} });
    const origin = "https://app.example";
    process.env.BETTER_AUTH_URL = origin;
    process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
    process.env.DATABASE_URL = url.href;
    await db`CREATE SCHEMA ${db(schema)}`;
    t.after(async () => {
      await closeRecords();
      await db`DROP SCHEMA ${db(schema)} CASCADE`;
      await db.end();
    });
    for (const file of ["001-identity.sql", "006-wellness.sql"])
      await db.unsafe(await readFile("migrations/" + file, "utf8"));
    function request(
      cookie: string,
      path: string,
      body?: string,
      type = "application/json",
      source = origin,
    ) {
      return new Request(origin + "/api/" + path, {
        method: body === undefined ? "GET" : "POST",
        headers: { cookie, origin: source, "content-type": type },
        body,
      });
    }
    async function account() {
      const email = randomBytes(10).toString("hex") + "@example.org";
      const invitation = await issueInvitation(db, email);
      const response = await register(
        request(
          "",
          "auth/sign-up/email",
          JSON.stringify({
            email,
            name: "Prueba",
            password: randomBytes(20).toString("hex"),
            invitation,
          }),
        ),
      );
      assert.equal(response.status, 200);
      const { user } = await response.json();
      return {
        cookie: response.headers.get("set-cookie")!.split(";")[0],
        id: user.id,
      };
    }
    const a = await account(),
      b = await account();
    const get = async (cookie: string, day = date) => {
      const response = await GET(request(cookie, "wellness?date=" + day));
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      return response.json();
    };
    const post = async (input: object, cookie = a.cookie) => {
      const response = await POST(
        request(cookie, "wellness", JSON.stringify(input)),
      );
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      return response.json();
    };
    assert.equal((await GET(request("", "wellness?date=" + date))).status, 401);
    assert.equal(
      (await GET(request(a.cookie, "wellness?date=" + date + "&date=" + date)))
        .status,
      400,
    );
    assert.equal((await POST(request("", "wellness", "{}"))).status, 401);
    assert.equal(
      (
        await POST(
          request(
            a.cookie,
            "wellness",
            "{}",
            "application/json",
            "https://evil.example",
          ),
        )
      ).status,
      403,
    );
    assert.equal(
      (await POST(request(a.cookie, "wellness", "{}", "text/plain"))).status,
      415,
    );
    assert.equal((await POST(request(a.cookie, "wellness", "{"))).status, 400);
    assert.equal(
      (await sync(request(a.cookie, "wellness/sync", "{}"))).status,
      401,
    );
    const empty = {
      settings: null,
      daily: { steps: null, activeKcal: null, sleepMinutes: null },
      connected: false,
    };
    assert.deepEqual(await get(a.cookie), empty);
    await post({ kind: "settings", settings: { ...settings, age: 45 } });
    await post({ kind: "settings", settings });
    await post({
      kind: "daily",
      date,
      daily: { steps: 22, sleepMinutes: 480 },
    });
    const first = await post({ kind: "connect" });
    const { token } = await post({ kind: "connect" });
    assert.notEqual(first.token, token);
    const [row] = await db`select digest from wellness_connections`;
    assert.equal(row.digest, createHash("sha256").update(token).digest("hex"));
    assert.equal((await upload({ date, steps: 5 }, first.token)).status, 401);
    const bearer = request("", "wellness?date=" + date);
    bearer.headers.set("authorization", "Bearer " + token);
    assert.equal((await GET(bearer)).status, 401);
    const results = await Promise.all([
      upload({ date, steps: 0 }, token),
      upload({ date, activeKcal: 123.5 }, token),
    ]);
    for (const result of results)
      assert.deepEqual(await result.json(), { ok: true });
    assert.deepEqual(await get(a.cookie), {
      settings,
      connected: true,
      daily: { steps: 0, activeKcal: 123.5, sleepMinutes: 480 },
    });
    assert.deepEqual(await get(a.cookie, "2024-03-01"), {
      ...empty,
      settings,
      connected: true,
    });
    assert.deepEqual(await get(b.cookie), empty);
    await post({ kind: "daily", date, daily: { sleepMinutes: null } });
    assert.equal((await get(a.cookie)).daily.sleepMinutes, null);
    await db`update wellness_connections set writes=59,window_start=now()`;
    const burst = await Promise.all(
      [1, 2].map((steps) => upload({ date, steps }, token)),
    );
    assert.deepEqual(burst.map((r) => r.status).sort(), [200, 429]);
    await db`update wellness_connections set window_start=now()-interval '2 minutes'`;
    assert.equal((await upload({ date, steps: 8 }, token)).status, 200);
    const other = await post({ kind: "connect" }, b.cookie);
    await post({ kind: "revoke" });
    assert.equal((await upload({ date, steps: 3 }, token)).status, 401);
    assert.equal((await get(a.cookie)).connected, false);
    assert.equal((await upload({ date, steps: 3 }, other.token)).status, 200);
    assert.equal((await get(a.cookie)).daily.steps, 8);
    await post({ kind: "connect" });
    await db`DELETE FROM "user" WHERE id=${a.id}`;
    assert.deepEqual(await readWellness(a.id, date), empty);
    assert.equal((await get(b.cookie)).daily.steps, 3);
  },
);
