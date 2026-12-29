import * as composition from "../src/app/api/composition/route";
import { GET as report } from "../src/app/api/reports/route";
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { issueInvitation } from "../src/server/identity/invitations";
import { POST as register } from "../src/app/api/auth/[...all]/route";
import * as meals from "../src/app/api/meals/route";
import * as weights from "../src/app/api/weights/route";
import { closeRecords } from "../src/server/records/db";

test(
  "dos sesiones reales mantienen privados comida y peso",
  { skip: !process.env.APP_TEST_DATABASE_URL },
  async (t) => {
    const url = process.env.APP_TEST_DATABASE_URL!;
    assert.equal(new URL(url).hostname, "127.0.0.1");
    const db = postgres(url);
    t.after(async () => {
      await closeRecords();
      await db.end();
    });
    const origin = "https://app.example";
    process.env.BETTER_AUTH_URL = origin;
    process.env.DATABASE_URL = url;
    process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
    function req(
      path: string,
      cookie: string,
      body?: object,
      method = body ? "POST" : "GET",
    ) {
      return new Request(origin + "/lajjokalories/api/" + path, {
        method,
        headers: { origin, cookie, "content-type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
    }
    async function account() {
      const email = randomBytes(8).toString("hex") + "@example.org";
      const invitation = await issueInvitation(db, email);
      const response = await register(
        req("auth/sign-up/email", "", {
          email,
          name: "Prueba",
          password: randomBytes(20).toString("hex"),
          invitation,
        }),
      );
      assert.equal(response.status, 200);
      return response.headers.get("set-cookie")!.split(";")[0];
    }
    const a = await account(),
      b = await account(),
      date = "2026-01-01";
    const measurement = { date, source: "Casa", waistCm: 86 };
    const createMeasurement = (data: object) =>
      composition.POST(req("composition", a, data));
    assert.equal(
      (await createMeasurement({ date, source: "Casa" })).status,
      400,
    );
    assert.equal(
      (await createMeasurement({ ...measurement, userId: "otro" })).status,
      400,
    );
    const saved = await createMeasurement(measurement);
    assert.equal(saved.status, 201);
    const measurementId = (await saved.json()).id;
    assert.deepEqual(
      await (await composition.GET(req("composition", b))).json(),
      [],
    );
    const del = (cookie: string) =>
      composition.DELETE(
        req("composition?id=" + measurementId, cookie, undefined, "DELETE"),
      );
    assert.equal((await del(b)).status, 404);
    assert.equal((await del(a)).status, 200);
    const created = await meals.POST(
      req("meals", a, {
        name: "Pan",
        time: "08:00",
        date,
        kcal: 100,
        protein: 3,
        carbs: 20,
        fat: 1,
      }),
    );
    assert.equal(created.status, 201);
    const { id } = await created.json();
    const path = "meals?date=" + date;
    assert.equal((await (await meals.GET(req(path, a))).json()).length, 1);
    assert.deepEqual(await (await meals.GET(req(path, b))).json(), []);
    const summary = async (cookie: string) =>
      (await (await report(req("reports?end=" + date, cookie))).json()).days;
    const days = await summary(a);
    assert.equal(days.length, 14);
    assert.equal(days[0].date, "2025-12-19");
    assert.equal(days[13].kcal, 100);
    assert.equal((await summary(b))[13].kcal, null);
    const remove = (cookie: string) =>
      meals.DELETE(req("meals?id=" + id, cookie, undefined, "DELETE"));
    assert.equal((await remove(b)).status, 404);
    assert.equal((await remove(a)).status, 200);
    assert.equal(
      (await weights.POST(req("weights", a, { date, kg: 70 }))).status,
      201,
    );
    assert.deepEqual(await (await weights.GET(req("weights", b))).json(), []);
    assert.equal((await weights.GET(req("weights", ""))).status, 401);
  },
);
