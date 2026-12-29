import { z } from "zod";

export const barcodeSchema = z.string().regex(/^(?:[0-9]{8}|[0-9]{12,14})$/);
const macro = z.number().min(0).max(100);
const name = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine((s) => s.isWellFormed() && !s.includes("\0"));
const product = z
  .object({
    product_name_es: z.string().nullish(),
    product_name: z.string().nullish(),
    nutriments: z.object({
      "energy-kcal_100g": z.number().min(0).max(1000),
      proteins_100g: macro,
      carbohydrates_100g: macro,
      fat_100g: macro,
    }),
  })
  .transform((p) => ({
    name: p.product_name_es?.trim() || p.product_name?.trim(),
    kcal: p.nutriments["energy-kcal_100g"],
    protein: p.nutriments.proteins_100g,
    carbs: p.nutriments.carbohydrates_100g,
    fat: p.nutriments.fat_100g,
  }));

export function normalizeProduct(barcode: string, raw: unknown) {
  const result = product.safeParse(raw);
  if (!result.success || !barcodeSchema.safeParse(barcode).success) return null;
  const label = name.safeParse(result.data.name);
  if (!label.success) return null;
  return { ...result.data, name: label.data, barcode };
}
export type Product = NonNullable<ReturnType<typeof normalizeProduct>>;

export function productPortion(product: Product, grams: number): Product {
  if (!Number.isFinite(grams) || grams <= 0)
    throw new RangeError("Porción inválida");
  const scale = (value: number) => {
    const total = (value * grams) / 100;
    if (!Number.isFinite(total)) throw new RangeError("Porción inválida");
    return total;
  };
  return {
    ...product,
    kcal: scale(product.kcal),
    protein: scale(product.protein),
    carbs: scale(product.carbs),
    fat: scale(product.fat),
  };
}
