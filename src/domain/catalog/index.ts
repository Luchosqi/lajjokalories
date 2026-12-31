import basics from "./basics.json";
import { adjust, type Nutrition } from "../estimate";

export type Item = Nutrition & {
  name: string;
  grams: number;
  unit: "g" | "ml";
  aliases?: string;
  brand?: string;
  barcode?: string;
  fdc?: number;
  serving?: boolean;
};
export type Row = [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number | null,
  "g" | "ml",
];

export const staples: Item[] = basics.map((item) => ({
  ...item,
  unit: "g",
  serving: true,
}));
export function packaged([
  barcode,
  name,
  brand,
  kcal,
  protein,
  carbs,
  fat,
  weight,
  unit,
]: Row): Item {
  return {
    barcode,
    name,
    brand,
    kcal,
    protein,
    carbs,
    fat,
    grams: weight ?? 100,
    unit,
    serving: weight !== null,
  };
}
// Household equivalents describe the suggested weight only. They are not exact measures.
export function portions(item: Item) {
  if (!item.serving) return null;
  if (item.fdc) {
    if (item.name === "Palta") return ["¼ palta", "½ palta", "1 palta"];
    if (item.name.startsWith("Huevo"))
      return ["½ huevo", "1 huevo", "2 huevos"];
    if (item.name.startsWith("Pan de molde"))
      return ["½ rebanada", "1 rebanada", "2 rebanadas"];
    if (
      /^(Arroz .* cocido|Fideos cocidos|Quínoa cocida|Lentejas cocidas|Porotos negros cocidos|Garbanzos cocidos)$/.test(
        item.name,
      )
    )
      return ["½ taza", "1 taza", "2 tazas"];
    if (
      /^(Plátano|Manzana con cáscara|Tortilla de .*|Pan pita)$/.test(item.name)
    )
      return ["½ unidad", "1 unidad", "2 unidades"];
  }
  return ["½ porción", "1 porción", "2 porciones"];
}
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/yogh?urt?s?\b/g, "yogur")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function indexCatalog(items: Item[]) {
  return items.map((item) => ({
    item,
    title: normalize(item.name),
    terms: normalize(
      [item.name, item.aliases, item.brand, item.barcode].join(" "),
    ),
  }));
}
export function searchCatalog(
  index: ReturnType<typeof indexCatalog>,
  query: string,
  limit = 12,
) {
  const key = normalize(query);
  if (!key) return [];
  const words = key.split(" ").slice(0, 10);
  const results: { score: number; item: Item }[] = [];
  for (const { item, title, terms } of index) {
    if (item.barcode === key) return [item];
    if (
      !words.every(
        (w) =>
          terms.includes(w) ||
          (w.length >= 4 && w.endsWith("s") && terms.includes(w.slice(0, -1))),
      )
    )
      continue;
    const score =
      (title === key
        ? 100
        : title.startsWith(key)
          ? 50
          : (" " + terms).includes(" " + key)
            ? 30
            : 10) +
      (item.fdc ? 45 : 0) +
      (item.serving ? 2 : 0);
    results.push({ item, score });
  }
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.item);
}
export function estimatePortion(item: Item, amount: number) {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 5000) return null;
  const scale = amount / 100;
  return adjust(
    {
      name: item.name,
      portion: amount.toLocaleString("es-CL") + " " + item.unit,
      kcal: item.kcal * scale,
      protein: item.protein * scale,
      carbs: item.carbs * scale,
      fat: item.fat * scale,
    },
    [],
  );
}
