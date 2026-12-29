import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import postgres from "postgres";
import { ZodError } from "zod";
import {
  addMeal,
  addWeight,
  deleteMeal,
  listMeals,
  listWeights,
} from "../src/server/records";
import { closeRecords } from "../src/server/records/db";

delete process.env.DATABASE_URL;

const date = "2024-02-29";
const meal = {
  name: "Ejemplo",
  time: "00:00",
  date,
  kcal: 1.5,
  carbs: 0,
  fat: 0,
  protein: 0,
};
const weight = { date, kg: 1.25 };

test("cada operación exige un titular válido antes de consultar", async () => {
  for (const user of ["", " \n", "\0", "\ud800"]) {
    await assert.rejects(listMeals(user, date), ZodError);
    await assert.rejects(listWeights(user), ZodError);
    await assert.rejects(addMeal(user, meal), ZodError);
    await assert.rejects(addWeight(user, weight), ZodError);
    await assert.rejects(deleteMeal(user, randomUUID()), ZodError);
  }
});

test("valida el calendario civil y la hora al minuto", async () => {
  for (const invalid of [
    "2023-02-29",
    "2024-04-31",
    "0000-01-01",
    date + "T00:00Z",
    "2024-3-1",
  ]) {
    await assert.rejects(listMeals("a", invalid), ZodError);
    await assert.rejects(addMeal("a", { ...meal, date: invalid }), ZodError);
    await assert.rejects(
      addWeight("a", { ...weight, date: invalid }),
      ZodError,
    );
  }
  for (const time of ["24:00", "00:60", "1:02", "01:02:03"])
    await assert.rejects(addMeal("a", { ...meal, time }), ZodError);
});

test("rechaza campos ajenos, identificadores y cantidades inválidas", async () => {
  for (const extra of [{ id: randomUUID() }, { userId: "b" }]) {
    await assert.rejects(addMeal("a", { ...meal, ...extra }), ZodError);
    await assert.rejects(addWeight("a", { ...weight, ...extra }), ZodError);
  }
  for (const value of [-1, Infinity, NaN, "1", null]) {
    for (const field of ["kcal", "carbs", "fat", "protein"])
      await assert.rejects(addMeal("a", { ...meal, [field]: value }), ZodError);
    await assert.rejects(addWeight("a", { ...weight, kg: value }), ZodError);
  }
  await assert.rejects(addWeight("a", { ...weight, kg: 0 }), ZodError);
  await assert.rejects(addMeal("a", { ...meal, name: "  " }), ZodError);
  await assert.rejects(deleteMeal("a", "x"), ZodError);
});

const url = process.env.RECORDS_TEST_DATABASE_URL;
test(
  "PostgreSQL conserva fechas, orden y aislamiento entre titulares",
  { skip: !url },
  async (t) => {
    const a = "test-" + randomUUID();
    const b = a + " ";
    process.env.DATABASE_URL = url!;
    const sql = postgres(url!);
    t.after(async () => {
      await closeRecords();
      try {
        await sql`delete from diary_meals where user_id in (${a}, ${b})`;
        await sql`delete from diary_weights where user_id in (${a}, ${b})`;
      } finally {
        await sql.end();
      }
    });
    const next = "2024-03-01";
    const late = await addMeal(a, { ...meal, time: "23:59" });
    const early = await addMeal(a, meal);
    assert.deepEqual(early, { ...meal, id: early.id });
    assert.notEqual(early.id, late.id);
    await addMeal(a, { ...meal, date: next });
    const other = await addMeal(b, meal);
    assert.equal(await deleteMeal(b, early.id), false);
    assert.deepEqual(await listMeals(a, date), [early, late]);
    assert.equal(await deleteMeal(a, early.id), true);
    assert.equal(await deleteMeal(a, early.id), false);
    assert.deepEqual(await listMeals(b, date), [other]);
    const later = await addWeight(a, { ...weight, date: next });
    const first = await addWeight(a, weight);
    assert.deepEqual(first, { ...weight, id: first.id });
    assert.deepEqual(await listWeights(b), []);
    await addWeight(b, weight);
    assert.deepEqual(await listWeights(a), [first, later]);
  },
);
