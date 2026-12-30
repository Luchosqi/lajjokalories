import test from "node:test";
import assert from "node:assert/strict";
import { breakfast, breakfastEstimate } from "../src/domain/breakfast";

test("la tostada ofrece tres porciones de palta y parte de media palta", () => {
  const { question, options } = breakfast.questions[0];
  assert.equal(question, "¿Cuánta palta usaste?");
  assert.deepEqual(
    options.map((option) => option.label),
    ["Un cuarto", "Media", "Una entera"],
  );
  assert.equal(breakfast.meal.name, "Tostada con palta");
  assert.equal(breakfast.meal.portion, "Una tostada con media palta");
  assert.deepEqual(breakfastEstimate(1), breakfast.meal);
});

test("cada porción ajusta las calorías y los macronutrientes", () => {
  const expected = [
    { kcal: 205, protein: 5, carbs: 30, fat: 7 },
    { kcal: 260, protein: 6, carbs: 32, fat: 12 },
    { kcal: 370, protein: 8, carbs: 36, fat: 22 },
  ];
  for (const [index, nutrients] of expected.entries()) {
    assert.deepEqual(breakfastEstimate(index), {
      ...breakfast.meal,
      ...nutrients,
    });
  }
});

test("repetir o cambiar la porción no acumula ajustes", () => {
  const base = { ...breakfast.meal };
  const quarter = breakfastEstimate(0);
  assert.deepEqual(breakfastEstimate(0), quarter);
  breakfastEstimate(2);
  assert.deepEqual(breakfastEstimate(0), quarter);
  assert.deepEqual(breakfast.meal, base);
});

test("un índice inválido vuelve a media palta", () => {
  for (const index of [-1, 3, 0.5, NaN, Infinity]) {
    assert.deepEqual(breakfastEstimate(index), breakfast.meal);
  }
});
