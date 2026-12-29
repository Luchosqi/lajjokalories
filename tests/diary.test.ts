import test from "node:test";
import assert from "node:assert/strict";
import { summary } from "../src/domain/diary";
const meal = {
  id: "1",
  date: "2026-01-12",
  time: "12:00",
  name: "Sopa",
  kcal: 350,
  protein: 15,
  carbs: 50,
  fat: 10,
};
test("agrupa por día civil y conserva el exceso sobre la meta", () => {
  const result = summary(
    [meal, { ...meal, date: "2026-01-13" }],
    meal.date,
    300,
  );
  assert.equal(result.balance, -50);
  assert.equal(result.progress, 1);
  assert.equal(result.totals.protein, 15);
  assert.equal(summary([], meal.date, 300).balance, 300);
});
test("rechaza cantidades negativas, no finitas y metas inválidas", () => {
  for (const kcal of [-1, NaN, Infinity])
    assert.throws(() => summary([{ ...meal, kcal }], meal.date, 300));
  assert.throws(() => summary([], meal.date, 0));
});
