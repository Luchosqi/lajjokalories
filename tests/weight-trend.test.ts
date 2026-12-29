import { weightTrend } from "../src/domain/weight-trend";
import assert from "node:assert/strict";
import test from "node:test";
test("cada fecha influye una vez y los períodos se calculan por días civiles", () => {
  const r = weightTrend(
    [
      ["2025-12-26", 99],
      ["2025-12-27", 79],
      ["2026-01-02", 81],
      ["2026-01-03", 76],
      ["2026-01-03", 80],
      ["2026-01-09", 80],
      ["2026-01-10", 70],
    ].map(([date, kg]) => ({ date: String(date), kg: Number(kg) })),
    "2026-01-09",
  );
  assert.deepEqual(r.current, { days: 2, average: 79 });
  assert.deepEqual(r.previous, { days: 2, average: 80 });
  assert.equal(r.change, -1);
  assert.equal(r.daily.at(-1)?.date, "2026-01-09");
});
test("no asigna cero a días ni semanas ausentes", () => {
  const r = weightTrend([{ date: "2024-02-29", kg: 75 }], "2024-03-01");
  assert.equal(r.current.average, 75);
  assert.equal(r.previous.average, null);
  assert.equal(r.change, null);
});
