import { randomUUID } from "node:crypto";
import { and, eq, getTableColumns } from "drizzle-orm";
import { integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { z } from "zod";
import { mealInput, owner } from "../records";
import { db } from "../records/db";

const ingredient = mealInput.omit({ date: true, time: true });
const nutrientKeys = ["kcal", "protein", "carbs", "fat"] as const;
const recipeInput = z.strictObject({
  name: ingredient.shape.name,
  servings: z.int32().positive(),
  ingredients: z.array(ingredient).min(1).max(100),
});
type RecipeInput = z.infer<typeof recipeInput>;

function perServing({ ingredients, servings }: RecipeInput) {
  const result = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const key of nutrientKeys) {
    const total = ingredients.reduce((sum, item) => sum + item[key], 0);
    result[key] = z.number().parse(total / servings);
  }
  return result;
}

export const recipes = pgTable("recipes", {
  id: uuid().primaryKey(),
  userId: text("user_id").notNull(),
  name: text().notNull(),
  servings: integer().notNull(),
  ingredients: jsonb().$type<RecipeInput["ingredients"]>().notNull(),
});
const { userId: recipeOwner, ...fields } = getTableColumns(recipes);

export async function listRecipes(userId: string) {
  const filter = eq(recipeOwner, owner.parse(userId));
  const rows = await db()
    .select(fields)
    .from(recipes)
    .where(filter)
    .orderBy(recipes.name, recipes.id);
  return rows.map((row) => ({ ...row, perServing: perServing(row) }));
}

export async function addRecipe(userId: string, input: unknown) {
  const recipe = recipeInput.parse(input);
  const nutrients = perServing(recipe);
  const row = { ...recipe, id: randomUUID(), userId: owner.parse(userId) };
  const [saved] = await db().insert(recipes).values(row).returning(fields);
  return { ...saved, perServing: nutrients };
}

export async function deleteRecipe(userId: string, id: string) {
  const filter = and(
    eq(recipeOwner, owner.parse(userId)),
    eq(recipes.id, z.uuid().parse(id)),
  );
  const removed = await db()
    .delete(recipes)
    .where(filter)
    .returning({ id: recipes.id });
  return removed.length === 1;
}
