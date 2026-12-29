import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import sharp from "sharp";
import { closeRecords } from "../src/server/records/db";
import { reserve, settle, totals, usage } from "../src/server/quota";
import { adminUsage, visionHandlers } from "../src/server/quota/http";
import { VisionError } from "../src/server/vision";

const origin = "https://app.example";
process.env.BETTER_AUTH_URL = origin;
const session = async () => "alice";
const get = () => new Request(origin + "/api/vision");
function post(headers = {}, body = new Uint8Array([255, 216, 255])) {
  return new Request(origin + "/api/vision", {
    method: "POST",
    headers: {
      origin,
      "content-type": "image/jpeg",
      "x-photo-consent": "yes",
      ...headers,
    },
    body,
  });
}

test("rechaza antes de reservar y protege los agregados", async () => {
  const { POST } = visionHandlers(session);
  assert.equal(
    (await visionHandlers(async () => null).POST(post())).status,
    401,
  );
  assert.equal(
    (await POST(post({ origin: "https://another.example" }))).status,
    403,
  );
  assert.equal((await POST(post({ "x-photo-consent": "no" }))).status, 403);
  assert.equal((await POST(post({ "content-type": "image/png" }))).status, 415);
  assert.equal(
    (await POST(post({}, new Uint8Array(4 * 1024 ** 2 + 1)))).status,
    413,
  );
  assert.equal((await POST(post({}, new Uint8Array(10)))).status, 400);
  delete process.env.ADMIN_USER_ID;
  assert.equal((await adminUsage(session)(get())).status, 403);
  process.env.ADMIN_USER_ID = "other";
  assert.equal((await adminUsage(session)(get())).status, 403);
  assert.equal((await adminUsage(async () => null)(get())).status, 401);
});

test(
  "reservas concurrentes, liquidación y privacidad",
  { skip: !process.env.APP_TEST_DATABASE_URL },
  async (t) => {
    const url = new URL(process.env.APP_TEST_DATABASE_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    const schema = "quota_" + randomBytes(8).toString("hex");
    url.searchParams.set("search_path", schema);
    process.env.DATABASE_URL = url.href;
    const pg = postgres(url.href, { max: 1 });
    await pg`CREATE SCHEMA ${pg(schema)}`;
    t.after(async () => {
      await closeRecords();
      await pg`DROP SCHEMA ${pg(schema)} CASCADE`;
      await pg.end();
    });
    assert.equal((await pg`SELECT current_schema() AS name`)[0].name, schema);
    await pg.unsafe(await readFile("migrations/003-quota.sql", "utf8"));
    process.env.VISION_BUDGET_USD = "invalid";
    assert.equal(await reserve("alice"), null);
    process.env.VISION_BUDGET_USD = "0.10";
    const burst = await Promise.all(
      Array.from({ length: 20 }, (_, i) => reserve("user" + i)),
    );
    const tickets = burst.filter((id) => id !== null);
    assert.equal(tickets.length, 2);
    assert.deepEqual(await totals(), {
      spentUsd: 0,
      reservedUsd: 0.1,
      budgetUsd: 0.1,
      requests: 2,
    });
    await Promise.all([
      settle(tickets[0], 0.001),
      settle(tickets[0], 0.001),
      settle(tickets[1], null),
    ]);
    assert.equal(await reserve("alice"), null);
    assert.deepEqual(await totals(), {
      spentUsd: 0.051,
      reservedUsd: 0,
      budgetUsd: 0.1,
      requests: 2,
    });

    process.env.VISION_BUDGET_USD = "5";
    let calls = 0;
    const handler = visionHandlers(session, async () => {
      calls++;
      return { meal: null, questions: [], costUsd: 0 };
    });
    const responses = await Promise.all(
      Array.from({ length: 24 }, () => handler.POST(post())),
    );
    assert.equal(calls, 10);
    assert.equal(responses.filter((r) => r.status === 429).length, 14);
    assert.deepEqual(await (await handler.GET(get())).json(), {
      used: 10,
      limit: 10,
    });
    assert.equal((await usage("bob")).used, 0);

    const bob = async () => "bob";
    process.env.OPENROUTER_API_KEY = "simulada";
    const real = visionHandlers(bob);
    const image = new Uint8Array(
      await sharp({
        create: { width: 8, height: 8, channels: 3, background: "green" },
      })
        .jpeg()
        .toBuffer(),
    );
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({
        usage: { cost: 0.003 },
        choices: [
          {
            finish_reason: "stop",
            message: { content: '{"meal":null,"questions":[]}' },
          },
        ],
      }),
    );
    assert.equal((await real.POST(post())).status, 400);
    assert.equal((await usage("bob")).used, 0);
    const result = await real.POST(post({}, image));
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await result.json(), { meal: null, questions: [] });
    for (const [failure, status] of [
      [new VisionError("missing_key"), 503],
      [new VisionError("timeout"), 504],
      [new VisionError("invalid_response", 0.004), 502],
      [new Error("privado"), 502],
    ] as const) {
      const response = await visionHandlers(bob, async () => {
        throw failure;
      }).POST(post());
      assert.equal(response.status, status);
      assert.deepEqual(await response.json(), {
        error: "Servicio no disponible",
      });
    }
    assert.equal((await usage("bob")).used, 4);
    process.env.ADMIN_USER_ID = "alice";
    assert.deepEqual(await (await adminUsage(session)(get())).json(), {
      spentUsd: 0.158,
      reservedUsd: 0,
      budgetUsd: 5,
      requests: 16,
    });
  },
);
test("el consentimiento fotográfico no autoriza texto ni datos vacíos", async () => {
  const { POST } = visionHandlers(session);
  const send = (body: string, consent = false) =>
    POST(
      new Request(origin + "/lajjokalories/api/vision", {
        method: "POST",
        headers: {
          origin,
          "content-type": "text/plain",
          "x-photo-consent": "yes",
          "x-text-consent": consent ? "yes" : "no",
        },
        body,
      }),
    );
  assert.equal((await send("pan")).status, 403);
  assert.equal((await send("  ", true)).status, 400);
  assert.equal((await send("x".repeat(801), true)).status, 400);
  assert.equal((await send("x".repeat(3201), true)).status, 413);
});
