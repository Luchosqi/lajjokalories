import assert from "node:assert/strict";
import test from "node:test";
import { energy, sleepGuide } from "../src/domain/energy";
const profile = { age: 30, cm: 180, kg: 80, sex: "M" as const, pal: 1.6 };
test("el mantenimiento incluye una sola vez la actividad habitual", () => {
  assert.deepEqual(energy(profile), {
    resting: 1782,
    maintenance: 2851,
    definition: 2566,
  });
  assert.equal(energy({ ...profile, kg: 59 })?.definition, null);
  assert.equal(energy({ ...profile, age: 17 }), null);
  assert.equal(energy({ ...profile, pal: NaN }), null);
});
test("sueño por grupo de edad adulto", () => {
  assert.deepEqual([17, 18, 60, 61, 64, 65].map(sleepGuide), [
    null,
    "7 horas o más",
    "7 horas o más",
    "7 a 9 horas",
    "7 a 9 horas",
    "7 a 8 horas",
  ]);
});
