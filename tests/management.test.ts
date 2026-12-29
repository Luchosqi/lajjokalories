import { addRecipe } from "../src/server/recipes";
import { writeWellness } from "../src/server/wellness";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import postgres from "postgres";
import { POST } from "../src/app/api/admin/invitations/route";
import { GET } from "../src/app/api/export/route";
import { handleAuth, getUserId } from "../src/server/identity";
import { digest, issueInvitation } from "../src/server/identity/invitations";
import { adminInvitations } from "../src/server/management/invitations";
import { exportData } from "../src/server/management/export";
import { addMeal, addWeight } from "../src/server/records";
import { closeRecords } from "../src/server/records/db";
import { writeTracking } from "../src/server/tracking";

const origin = "https://management.example";
function post(
  body: string,
  cookie = "",
  source = origin,
  type = "application/json",
  path = "admin/invitations",
) {
  return new Request(origin + "/lajjokalories/api/" + path, {
    method: "POST",
    headers: {
      cookie,
      ...(source ? { origin: source } : {}),
      "content-type": type,
    },
    body,
  });
}
function check(response: Response, status: number) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
}

test("sesión, administrador y origen son obligatorios", async () => {
  process.env.BETTER_AUTH_URL = origin;
  delete process.env.ADMIN_USER_ID;
  const send = adminInvitations(async () => "a");
  check(await send(post("{}")), 403);
  process.env.ADMIN_USER_ID = "b";
  check(await send(post("{}")), 403);
  process.env.ADMIN_USER_ID = "a";
  for (const source of ["", "https://other.example"])
    check(await send(post("{}", "", source)), 403);
  check(await adminInvitations(async () => null)(post("{}")), 401);
  check(await exportData(async () => null)(new Request(origin)), 401);
  const failure = await adminInvitations(async () => {
    throw Error("secret");
  })(post("{}"));
  check(failure, 500);
  assert.doesNotMatch(await failure.text(), /secret/);
});

test(
  "invitación, límite concurrente y descarga entre dos sesiones reales",
  { skip: !process.env.APP_TEST_DATABASE_URL },
  async (t) => {
    const url = process.env.APP_TEST_DATABASE_URL!;
    assert.equal(new URL(url).hostname, "127.0.0.1");
    process.env.DATABASE_URL = url;
    process.env.BETTER_AUTH_URL = origin;
    process.env.BETTER_AUTH_SECRET = randomUUID() + randomUUID();
    const sql = postgres(url);
    t.after(async () => {
      await closeRecords();
      await sql.end();
    });
    const download = (cookie: string, query = "") =>
      new Request(origin + "/lajjokalories/api/export" + query, {
        headers: { cookie },
      });
    async function signup(email: string, invitation: string) {
      const response = await handleAuth(
        post(
          JSON.stringify({
            email,
            invitation,
            password: randomUUID(),
            name: "Test",
          }),
          "",
          origin,
          "application/json",
          "auth/sign-up/email",
        ),
      );
      check(response, 200);
      const cookie = response.headers.get("set-cookie")!.split(";")[0];
      const id = await getUserId(download(cookie));
      assert.ok(id);
      return { cookie, id };
    }
    const first = randomUUID() + "@example.org";
    const a = await signup(first, await issueInvitation(sql, first));
    process.env.ADMIN_USER_ID = a.id;
    const email = randomUUID() + "@example.org";
    const body = JSON.stringify({ email: " " + email.toUpperCase() + " " });
    const invite = () => POST(post(body, a.cookie));
    const created = await invite();
    check(created, 201);
    const result = await created.json();
    assert.deepEqual(Object.keys(result), ["invitation"]);
    assert.match(result.invitation, /^[\w-]{43}$/);
    const [row] =
      await sql`SELECT digest FROM identity_invitation WHERE email=${email}`;
    assert.equal(row.digest, digest(result.invitation));
    const b = await signup(email, result.invitation);
    check(await POST(post(body, b.cookie)), 403);
    check(await POST(post("{", a.cookie)), 400);
    check(await POST(post('{"email":"bad"}', a.cookie)), 400);
    check(
      await POST(post(JSON.stringify({ email, userId: a.id }), a.cookie)),
      400,
    );
    check(await POST(post(body, a.cookie, origin, "text/plain")), 415);
    check(await POST(post("x".repeat(2049), a.cookie)), 413);
    const burst = await Promise.all(Array.from({ length: 6 }, invite));
    assert.deepEqual(
      burst.map((r) => r.status).sort(),
      [201, 201, 201, 201, 429, 429],
    );
    await sql`UPDATE identity_limit SET expires_at=now() WHERE bucket=${"admin-invitations:" + a.id}`;
    check(await invite(), 201);

    const empty = await GET(download(a.cookie));
    check(empty, 200);
    assert.deepEqual(await empty.json(), {
      profile: null,
      settings: null,
      activity: [],
      recipes: [],
      measurements: [],
      water: [],
      favorites: [],
      meals: [],
      weights: [],
    });
    const date = "2026-01-01";
    async function seed(id: string, name: string, kg: number) {
      const meal = { name, kcal: 220, protein: 5, carbs: 30, fat: 9 };
      const profile = { ...meal, heightCm: 175, targetKg: kg };
      const settings = { age: 32, kg, cm: 175, pal: 1.6, sex: "M" };
      await writeTracking(id, { kind: "profile", profile, settings });
      const daily = { steps: kg * 10, sleepMinutes: 400, activeKcal: kg };
      await writeWellness(id, { kind: "daily", date, daily });
      await writeWellness(id, { kind: "connect" });
      const { perServing, ...recipe } = await addRecipe(id, {
        name,
        servings: 2,
        ingredients: [meal],
      });
      const [measurement] =
        await sql`INSERT INTO body_measurements(user_id,date,source,waist_cm) VALUES(${id},${date},${name},${kg}) RETURNING id`;
      await writeTracking(id, { kind: "favorite", meal });
      await writeTracking(id, { kind: "water", date, waterMl: kg * 10 });
      const [favorite] =
        await sql`SELECT id FROM tracking_favorites WHERE user_id=${id}`;
      return {
        profile,
        settings,
        activity: [{ date, ...daily }],
        recipes: [recipe],
        measurements: [
          {
            id: measurement.id,
            date,
            source: name,
            waistCm: kg,
            bodyFatPct: null,
            muscleKg: null,
            visceralFat: null,
          },
        ],
        favorites: [{ ...meal, id: favorite.id }],
        water: [{ date, waterMl: kg * 10 }],
        meals: [
          await addMeal(id, { ...meal, date, time: "09:00" }),
          await addMeal(id, { ...meal, date: "2026-02-01", time: "08:00" }),
        ],
        weights: [await addWeight(id, { date, kg })],
      };
    }
    const mine = await seed(a.id, "A", 75);
    const theirs = await seed(b.id, "B", 80);
    const response = await GET(download(a.cookie, "?userId=" + b.id));
    check(response, 200);
    assert.match(
      response.headers.get("content-disposition")!,
      /^attachment; filename="lajjokalories\.json"$/,
    );
    assert.match(response.headers.get("content-type")!, /^application\/json/);
    assert.deepEqual(await response.json(), mine);
    assert.deepEqual(await (await GET(download(b.cookie))).json(), theirs);
  },
);
