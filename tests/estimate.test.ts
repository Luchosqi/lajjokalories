import test from "node:test";
import assert from "node:assert/strict";
import { adjust } from "../src/domain/estimate";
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
