import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { ZodError } from "zod";
import { issueInvitation } from "../src/server/identity/invitations";
import { POST as register } from "../src/app/api/auth/[...all]/route";
import { GET, POST } from "../src/app/api/tracking/route";
import { readTracking, writeTracking } from "../src/server/tracking";
import { closeRecords } from "../src/server/records/db";

const date = "2024-02-29";
const meal = { name: "Pan", kcal: 120, protein: 3.5, carbs: 20, fat: 1 };
const profile = {
  ...meal,
  name: "Ana",
  kcal: 2000,
  heightCm: 165,
  targetKg: 61.5,
};
const water = { kind: "water", date, waterMl: 500 };

test("rechaza fechas, cantidades, campos y variantes inválidas antes de consultar PostgreSQL", async () => {
  for (const invalid of ["0000-01-01", "2025-02-29", "2024-2-9", null]) {
    await assert.rejects(readTracking("a", invalid), ZodError);
    await assert.rejects(
      writeTracking("a", { ...water, date: invalid }),
      ZodError,
    );
  }
  for (const invalid of [
    { ...water, userId: "b" },
    { ...water, waterMl: -1 },
    { ...water, waterMl: 1.5 },
    { ...water, waterMl: "1" },
    { ...water, waterMl: 2147483648 },
    { kind: "remove", id: "bad" },
    { kind: "other" },
    ...[
      { name: " " },
      { name: "a\0" },
      { name: "x".repeat(201) },
      { protein: Infinity },
      { kcal: -1 },
      { id: "extra" },
    ].map((fields) => ({ kind: "favorite", meal: { ...meal, ...fields } })),
    ...[
      { heightCm: 0 },
      { targetKg: -1 },
      { kcal: 0 },
      { fat: null },
      { userId: "b" },
    ].map((fields) => ({
      kind: "profile",
      profile: { ...profile, ...fields },
    })),
  ])
    await assert.rejects(writeTracking("a", invalid), ZodError);
});

test("exige un titular válido para leer y escribir", async () => {
  for (const id of ["", " ", "\0", "\ud800"]) {
    await assert.rejects(readTracking(id, date), ZodError);
    await assert.rejects(writeTracking(id, water), ZodError);
  }
});

test(
  "sesiones privadas, objetivos, agua absoluta, favoritos y borrado en cascada",
  { skip: !process.env.APP_TEST_DATABASE_URL },
  async (t) => {
    const url = new URL(process.env.APP_TEST_DATABASE_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.search, "");
    const schema = "test_tracking_" + randomBytes(8).toString("hex");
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
    for (const file of [
      "001-identity.sql",
      "005-tracking.sql",
      "006-wellness.sql",
      "008-optional-weight-goal.sql",
    ])
      await db.unsafe(await readFile("migrations/" + file, "utf8"));
    function request(
      cookie: string,
      path: string,
      body?: string,
      type = "application/json",
      source = origin,
    ) {
      return new Request(origin + "/lajjokalories/api/" + path, {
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
      const response = await GET(request(cookie, "tracking?date=" + day));
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(response.status, 200);
      return response.json();
    };
    const post = async (cookie: string, input: object) => {
      const response = await POST(
        request(cookie, "tracking", JSON.stringify(input)),
      );
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true });
    };
    assert.equal((await GET(request("", "tracking?date=" + date))).status, 401);
    for (const query of [
      "",
      "?date=" + date + "&date=" + date,
      "?date=" + date + "&userId=b",
      "?date=2025-02-29",
    ])
      assert.equal(
        (await GET(request(a.cookie, "tracking" + query))).status,
        400,
      );
    assert.equal(
      (
        await POST(
          request(
            a.cookie,
            "tracking",
            "{}",
            "application/json",
            "https://other.example",
          ),
        )
      ).status,
      403,
    );
    for (const [body, type, status] of [
      ["{", "application/json", 400],
      ["{}", "text/plain", 415],
      ["x".repeat(8193), "application/json", 413],
      ["{}", "application/json", 400],
    ] as const)
      assert.equal(
        (await POST(request(a.cookie, "tracking", body, type))).status,
        status,
      );

    const empty = { profile: null, waterMl: 0, favorites: [] };
    assert.deepEqual(await get(a.cookie), empty);
    await post(a.cookie, {
      kind: "profile",
      profile: { ...profile, kcal: 1800 },
    });
    await post(a.cookie, {
      kind: "profile",
      profile: { ...profile, targetKg: null },
      settings: { sex: "M", age: 32, cm: 175, kg: 80, pal: 1.6 },
    });
    assert.equal((await get(a.cookie)).profile.targetKg, null);
    assert.equal(
      (await db`SELECT count(*)::int AS count FROM wellness_settings`)[0].count,
      1,
    );
    await post(a.cookie, { kind: "profile", profile });
    await post(a.cookie, water);
    await post(a.cookie, { ...water, waterMl: 250 });
    await post(a.cookie, { kind: "favorite", meal });
    const { id } = (await get(a.cookie)).favorites[0];
    const saved = { profile, waterMl: 250, favorites: [{ id, ...meal }] };
    assert.deepEqual(await get(b.cookie), empty);
    await post(b.cookie, water);
    await post(b.cookie, { kind: "remove", id });
    assert.deepEqual(await get(a.cookie), saved);
    assert.deepEqual(await get(a.cookie, "2024-03-01"), {
      ...saved,
      waterMl: 0,
    });
    await post(a.cookie, { kind: "remove", id });
    assert.deepEqual(await get(a.cookie), { ...saved, favorites: [] });
    await post(a.cookie, { kind: "favorite", meal });
    await db`DELETE FROM "user" WHERE id=${a.id}`;
    assert.deepEqual(await readTracking(a.id, date), empty);
    await assert.rejects(
      writeTracking(a.id, water),
      (error: unknown) =>
        error instanceof Error &&
        error.cause instanceof postgres.PostgresError &&
        error.cause.code === "23503",
    );
    assert.deepEqual(await get(b.cookie), { ...empty, waterMl: 500 });
    await db`DELETE FROM "user" WHERE id=${b.id}`;
  },
);
