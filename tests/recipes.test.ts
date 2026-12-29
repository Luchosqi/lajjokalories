import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import postgres from "postgres";
import { closeRecords } from "../src/server/records/db";
import { recipeHandler } from "../src/server/recipes/http";

delete process.env.DATABASE_URL;
const origin = (process.env.BETTER_AUTH_URL = "https://app.example");
const item = { name: "Avena", kcal: 200, protein: 6, carbs: 30, fat: 4 };
const recipe = {
  name: "Desayuno",
  servings: 2,
  ingredients: [
    item,
    { name: "Leche", kcal: 91, protein: 5, carbs: 7, fat: 2 },
  ],
};
function request(
  user: string | null,
  method: string,
  body?: unknown,
  query = "",
  source = origin,
) {
  return recipeHandler(async () => user)(
    new Request(origin + "/api/recipes" + query, {
      method,
      headers: { origin: source, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
test("recetas exige sesión, origen y datos válidos antes de consultar", async () => {
  for (const method of ["POST", "GET", "DELETE"])
    assert.equal((await request(null, method)).status, 401);
  assert.equal(
    (await request("a", "POST", recipe, "", "https://other.example")).status,
    403,
  );
  assert.equal((await request("a", "DELETE", undefined, "?id=x")).status, 400);
  assert.equal((await request("a", "POST", "x".repeat(131072))).status, 413);
  for (const extra of [
    { name: " " },
    { servings: 0 },
    { servings: 1.5 },
    { servings: "1" },
    { ingredients: [] },
    { ingredients: Array(101).fill(item) },
    { userId: "b" },
    { id: randomUUID() },
    { perServing: item },
    { ingredients: [{ ...item, fat: -1 }] },
    { ingredients: [{ ...item, name: "\0" }] },
    { ingredients: [{ ...item, extra: 1 }] },
    { ingredients: Array(2).fill({ ...item, kcal: Number.MAX_VALUE }) },
  ]) {
    assert.equal(
      (await request("a", "POST", { ...recipe, ...extra })).status,
      400,
    );
  }
});
const url = process.env.RECORDS_TEST_DATABASE_URL;
test(
  "PostgreSQL conserva ingredientes, calcula porciones y aísla recetas por sesión",
  { skip: !url },
  async (t) => {
    process.env.DATABASE_URL = url!;
    const sql = postgres(url!);
    const a = randomUUID(),
      b = randomUUID();
    t.after(async () => {
      await closeRecords();
      try {
        await sql`delete from "user" where id in (${a},${b})`;
      } finally {
        await sql.end();
      }
    });
    for (const id of [a, b])
      await sql`insert into "user"(id,name,email) values (${id},'Test',${id + "@example.com"})`;
    const created = await request(a, "POST", recipe);
    assert.equal(created.status, 201);
    const saved = await created.json();
    assert.deepEqual(saved, {
      ...recipe,
      id: saved.id,
      perServing: { kcal: 145.5, protein: 5.5, carbs: 18.5, fat: 3 },
    });
    const list = await request(a, "GET");
    assert.equal(list.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await list.json(), [saved]);
    assert.deepEqual(
      await (await request(b, "GET", undefined, "?userId=" + a)).json(),
      [],
    );
    const query = "?id=" + saved.id;
    assert.equal((await request(b, "DELETE", undefined, query)).status, 404);
    assert.deepEqual(
      await (await request(a, "DELETE", undefined, query)).json(),
      { deleted: true },
    );
    assert.equal((await request(a, "DELETE", undefined, query)).status, 404);
    assert.equal((await request(b, "POST", recipe)).status, 201);
    await sql`delete from "user" where id=${b}`;
    assert.deepEqual(await (await request(b, "GET")).json(), []);
  },
);
