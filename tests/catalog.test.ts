import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  estimatePortion,
  staples,
  packaged,
  indexCatalog,
  searchCatalog,
  portions,
  type Row,
} from "../src/domain/catalog";
import { mealInput } from "../src/server/records";

const rows: Row[] = JSON.parse(
  readFileSync("public/catalog/chile.json", "utf8"),
);
const index = indexCatalog([...staples, ...rows.map(packaged)]);
test("el catálogo tiene códigos únicos y las porciones caben en el diario", () => {
  assert.ok(rows.length > 8000);
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  assert.equal(new Set(staples.map((x) => x.fdc)).size, staples.length);
  for (const { item } of index) {
    const value = estimatePortion(item, item.grams);
    assert.ok(value);
    const { portion, name, ...nutrition } = value;
    mealInput.parse({
      ...nutrition,
      name: [name, item.brand, portion].filter(Boolean).join(" · "),
      date: "2026-12-31",
      time: "12:30",
    });
    assert.ok(["ml", "g"].includes(item.unit));
  }
});
test("acentos, plurales, equivalencias locales y palabras en cualquier orden", () => {
  assert.equal(searchCatalog(index, " PLATANO ")[0].name, "Plátano");
  assert.equal(searchCatalog(index, "palta")[0].name, "Palta");
  assert.ok(
    searchCatalog(index, "marraqueta").some((x) => x.name === "Pan francés"),
  );
  assert.ok(
    searchCatalog(index, "huevos").some((x) => x.name === "Huevo duro"),
  );
  const hits = searchCatalog(index, "soprole yogur", 5);
  assert.equal(hits.length, 5);
  assert.deepEqual(hits, searchCatalog(index, "soprole yoghurt", 5));
  assert.ok(hits.every((x) => /soprole/i.test(x.name + x.brand)));
  assert.deepEqual(searchCatalog(index, "   "), []);
  assert.deepEqual(searchCatalog(index, "xyzsincoincidencias"), []);
});
test("un código exacto identifica un único envase y respeta los ml", () => {
  const drink = rows.find((r) => r[8] === "ml" && r[3] > 0)!;
  const result = searchCatalog(index, drink[0]);
  assert.equal(result.length, 1);
  assert.equal(estimatePortion(result[0], 150)?.portion, "150 ml");
  assert.equal(
    estimatePortion(result[0], 150)?.kcal,
    Math.round(drink[3] * 1.5),
  );
  assert.equal(searchCatalog(index, "7802900392055")[0].grams, 120);
});
test("medidas caseras, límites y redondeo tras ajustar la cantidad", () => {
  const item = searchCatalog(index, "palta")[0];
  assert.equal(portions(item)?.[1], "½ palta");
  assert.equal(estimatePortion(item, 70)?.kcal, 112);
  assert.equal(estimatePortion(item, 35.5)?.kcal, 57);
  assert.equal(estimatePortion(item, 140)?.fat, 20.5);
  for (const n of [0, -1, NaN, Infinity, 5001])
    assert.equal(estimatePortion(item, n), null);
});
