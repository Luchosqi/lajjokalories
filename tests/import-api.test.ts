import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { importHandler } from "../src/server/imports";
import { addWeight, listWeights } from "../src/server/records";
import { closeRecords } from "../src/server/records/db";

const origin = (process.env.BETTER_AUTH_URL = "https://app.example");
const row = { date: "2024-02-29", kg: 71 };
function req(body: unknown, source = origin, type = "application/json") {
  return new Request(origin + "/api/weights/import", {
    method: "POST",
    headers: { origin: source, "content-type": type },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
test("importación privada y validación previa a la escritura", async () => {
  let calls = 0;
  const post = importHandler(
    async () => "account",
    async (user, rows) => {
      calls++;
      assert.equal(user, "account");
      assert.equal(rows.length, 500);
      return 1;
    },
  );
  const valid = { weights: Array(500).fill(row) };
  assert.equal((await importHandler(async () => null)(req(valid))).status, 401);
  assert.equal((await post(req(valid, "https://other.example"))).status, 403);
  assert.equal((await post(req(valid, origin, "text/xml"))).status, 415);
  assert.equal((await post(req(" ".repeat(65537)))).status, 413);
  for (const bad of [
    "{",
    { weights: [] },
    { ...valid, userId: "b" },
    { weights: Array(501).fill(row) },
    ...[
      { kg: 0 },
      { kg: "1" },
      { date: "2023-02-29" },
      { date: "0000-01-01" },
      { userId: "b" },
    ].map((fields) => ({ weights: [row, { ...row, ...fields }] })),
  ]) {
    assert.equal((await post(req(bad))).status, 400);
  }
  assert.equal(calls, 0);
  const response = await post(req(valid));
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), { inserted: 1, skipped: 499 });
  assert.equal(calls, 1);
});

test(
  "deduplica en PostgreSQL por cuenta incluso con lotes concurrentes",
  { skip: !process.env.APP_TEST_DATABASE_URL },
  async (t) => {
    const url = process.env.APP_TEST_DATABASE_URL!;
    assert.equal(new URL(url).hostname, "127.0.0.1");
    process.env.DATABASE_URL = url;
    t.after(closeRecords);
    const a = randomUUID(),
      b = randomUUID();
    await addWeight(a, row);
    const rows = [row, row, { ...row, kg: 72 }, { ...row, date: "2024-03-01" }];
    async function submit(user: string, weights = rows) {
      const res = await importHandler(async () => user)(req({ weights }));
      assert.equal(res.status, 200);
      return res.json();
    }
    const results = await Promise.all([
      submit(a),
      submit(a, rows.toReversed()),
    ]);
    assert.deepEqual(
      results.sort((x, y) => x.inserted - y.inserted),
      [
        { inserted: 0, skipped: 4 },
        { inserted: 2, skipped: 2 },
      ],
    );
    assert.deepEqual(await submit(a), { inserted: 0, skipped: 4 });
    assert.deepEqual(await submit(b), { inserted: 3, skipped: 1 });
    assert.equal((await listWeights(a)).length, 3);
    assert.equal((await listWeights(b)).length, 3);
  },
);
