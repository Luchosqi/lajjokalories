import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import postgres from "postgres";
import { recordHandlers } from "../src/server/http/records";
import { addMeal, listMeals } from "../src/server/records";
import { closeRecords } from "../src/server/records/db";

delete process.env.DATABASE_URL;
const origin = (process.env.BETTER_AUTH_URL = "https://app.example");
const meal = {
  name: "Fruta",
  date: "2026-01-02",
  time: "10:00",
  kcal: 120,
  protein: 1,
  carbs: 25,
  fat: 0,
};
function patch(user: string | null, id: string, body: unknown) {
  return recordHandlers(async () => user).meals(
    new Request(origin + "/api/meals?id=" + id, {
      method: "PATCH",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
test("PATCH exige sesión, UUID y una comida completa sin id ni titular", async () => {
  const id = randomUUID();
  assert.equal((await patch(null, id, meal)).status, 401);
  assert.equal((await patch("a", "x", meal)).status, 400);
  for (const extra of [
    { id },
    { userId: "b" },
    { date: "2026-02-29" },
    { fat: -1 },
    { time: undefined },
  ])
    assert.equal((await patch("a", id, { ...meal, ...extra })).status, 400);
});
const url = process.env.RECORDS_TEST_DATABASE_URL;
test(
  "PATCH solo modifica la comida del titular y conserva su UUID",
  { skip: !url },
  async (t) => {
    process.env.DATABASE_URL = url!;
    const sql = postgres(url!);
    const user = randomUUID();
    t.after(async () => {
      await closeRecords();
      try {
        await sql`delete from diary_meals where user_id=${user}`;
      } finally {
        await sql.end();
      }
    });
    const before = await addMeal(user, meal);
    const edit = {
      name: "Pan",
      date: "2026-01-03",
      time: "11:30",
      kcal: 140,
      protein: 4,
      carbs: 23,
      fat: 2,
    };
    assert.equal((await patch("otro", before.id, edit)).status, 404);
    assert.deepEqual(await listMeals(user, meal.date), [before]);
    const res = await patch(user, before.id, edit);
    assert.equal(res.status, 200);
    const after = { ...edit, id: before.id };
    assert.deepEqual(await res.json(), after);
    assert.deepEqual(await listMeals(user, meal.date), []);
    assert.deepEqual(await listMeals(user, edit.date), [after]);
  },
);
