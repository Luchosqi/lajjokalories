import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProduct, productPortion } from "../src/domain/product";

const code = "0780000000001";
const nutriments = {
  "energy-kcal_100g": 120,
  proteins_100g: 0,
  carbohydrates_100g: 21,
  fat_100g: 4,
};
const raw = { product_name_es: "  Prueba ", product_name: "Test", nutriments };
test("preserva ceros, prefiere español y escala sin alterar la base", () => {
  const p = normalizeProduct(code, raw)!;
  assert.deepEqual(p, {
    name: "Prueba",
    barcode: code,
    kcal: 120,
    protein: 0,
    carbs: 21,
    fat: 4,
  });
  assert.deepEqual(productPortion(p, 12.5), {
    ...p,
    kcal: 15,
    carbs: 2.625,
    fat: 0.5,
  });
  assert.equal(p.kcal, 120);
  assert.equal(
    normalizeProduct(code, { ...raw, product_name_es: " " })?.name,
    "Test",
  );
  for (const grams of [0, -1, NaN, Infinity, Number.MAX_VALUE])
    assert.throws(() => productPortion(p, grams), RangeError);
});
test("rechaza nombres y nutrientes inválidos sin completar con ceros", () => {
  for (const key of Object.keys(nutriments))
    for (const value of [undefined, null, "1", NaN, Infinity, -1, 1001]) {
      assert.equal(
        normalizeProduct(code, {
          ...raw,
          nutriments: { ...nutriments, [key]: value },
        }),
        null,
      );
    }
  for (const product_name of [" ", "a".repeat(201), "\0"])
    assert.equal(normalizeProduct(code, { product_name, nutriments }), null);
});
