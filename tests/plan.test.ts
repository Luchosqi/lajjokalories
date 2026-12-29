import test from "node:test";
import assert from "node:assert/strict";
import { suggestedPlan } from "../src/domain/plan";
const input = { age: 35, sex: "F" as const, kg: 75, cm: 170, pal: 1.6 };
test("se puede crear un plan sin peso objetivo ni macros", () => {
  const result = suggestedPlan(input, "lean")!;
  const { kcal, carbs, protein, fat } = result.targets;
  assert.equal(kcal, Math.round(result.maintenance * 0.9));
  assert.ok(Math.abs(kcal - carbs * 4 - protein * 4 - fat * 9) <= 2);
  assert.equal(
    suggestedPlan(input, "maintain")?.targets.kcal,
    result.maintenance,
  );
});
test("no propone un recorte cuando el cálculo no corresponde", () => {
  assert.equal(suggestedPlan({ ...input, age: 17 }, "lean"), null);
  assert.equal(suggestedPlan({ ...input, kg: 53 }, "lean")?.cut, false);
});
