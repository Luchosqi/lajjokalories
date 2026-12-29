import test from "node:test";
import assert from "node:assert/strict";
import { adjust, scaleEstimate } from "../src/domain/estimate";
test("aplica diferencias sin acumular cambios previos y rechaza totales imposibles", () => {
  const base = {
    name: "Pan",
    portion: "Una unidad",
    kcal: 250,
    protein: 9,
    carbs: 45,
    fat: 4,
  };
  const half = {
    label: "Medio",
    kcal: -125,
    protein: -4.5,
    carbs: -22.5,
    fat: -2,
  };
  assert.equal(adjust(base, [half, undefined])?.protein, 4.5);
  assert.equal(adjust(base, [])?.kcal, 250);
  assert.equal(adjust(base, [half, half, half]), null);
});
test("media porción ajusta todos los nutrientes desde la cantidad de referencia", () => {
  const meal = {
    name: "Granola",
    portion: "100 g",
    kcal: 421,
    protein: 7.2,
    carbs: 60,
    fat: 13,
  };
  assert.deepEqual(scaleEstimate(meal, 0.5), {
    name: "Granola",
    portion: "0,5 × 100 g",
    kcal: 211,
    protein: 3.6,
    carbs: 30,
    fat: 6.5,
  });
  for (const n of [NaN, 0, -1, Infinity, 101])
    assert.equal(scaleEstimate(meal, n), null);
});
