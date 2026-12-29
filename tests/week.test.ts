import test from "node:test";
import assert from "node:assert/strict";
import { average } from "../src/domain/week";
import { reportHandler } from "../src/server/reports";
test("un cero registrado sí cuenta, los días faltantes se omiten", () => {
  const empty = {
    date: "2026-01-01",
    steps: null,
    meals: 0,
    waterMl: null,
    kcal: null,
    protein: null,
    activeKcal: null,
    sleepMinutes: null,
  };
  assert.deepEqual(
    average(
      [empty, { ...empty, steps: 0 }, { ...empty, steps: 7000 }],
      "steps",
    ),
    { count: 2, mean: 3500 },
  );
  assert.equal(average([empty], "kcal").mean, null);
});
test("el informe exige sesión y fecha civil válida", async () => {
  const req = new Request(
    "https://app.example/lajjokalories/api/reports?end=2026-02-30",
  );
  assert.equal((await reportHandler(async () => null)(req)).status, 401);
  assert.equal((await reportHandler(async () => "test")(req)).status, 400);
});
