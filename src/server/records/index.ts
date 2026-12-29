import { randomUUID } from "node:crypto";
import { and, eq, getTableColumns } from "drizzle-orm";
import { z } from "zod";
import type { Meal } from "../../domain/diary";
import { db } from "./db";
import { meals, weights } from "./schema";

export const owner = z
  .string()
  .regex(/\S/)
  .refine((s) => s.isWellFormed() && !s.includes("\0"));
const civilDate = z.iso.date().refine((s) => !s.startsWith("0000"));
const amount = z.number().nonnegative();
export const mealInput = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((s) => s.isWellFormed() && !s.includes("\0")),
  time: z.iso.time({ precision: -1 }),
  date: civilDate,
  kcal: amount,
  protein: amount,
  carbs: amount,
  fat: amount,
});
const weightInput = z.strictObject({
  date: civilDate,
  kg: z.number().positive(),
});
export type Weight = z.infer<typeof weightInput> & { id: string };

const { userId: mealOwner, ...mealFields } = getTableColumns(meals);
const { userId: weightOwner, ...weightFields } = getTableColumns(weights);

export async function listMeals(userId: string, date: string): Promise<Meal[]> {
  const filter = and(
    eq(mealOwner, owner.parse(userId)),
    eq(meals.date, civilDate.parse(date)),
  );
  return db()
    .select(mealFields)
    .from(meals)
    .where(filter)
    .orderBy(meals.time, meals.id);
}

export async function addMeal(userId: string, input: unknown): Promise<Meal> {
  const row = {
    userId: owner.parse(userId),
    ...mealInput.parse(input),
    id: randomUUID(),
  };
  const [meal] = await db().insert(meals).values(row).returning(mealFields);
  return meal;
}

function mealFilter(userId: string, id: string) {
  return and(
    eq(mealOwner, owner.parse(userId)),
    eq(meals.id, z.uuid().parse(id)),
  );
}

export async function updateMeal(
  userId: string,
  id: string,
  input: unknown,
): Promise<Meal | undefined> {
  const filter = mealFilter(userId, id);
  const values = mealInput.parse(input);
  const [meal] = await db()
    .update(meals)
    .set(values)
    .where(filter)
    .returning(mealFields);
  return meal;
}

export async function deleteMeal(userId: string, id: string): Promise<boolean> {
  const filter = mealFilter(userId, id);
  const removed = await db()
    .delete(meals)
    .where(filter)
    .returning({ id: meals.id });
  return removed.length === 1;
}

export async function listWeights(userId: string): Promise<Weight[]> {
  const filter = eq(weightOwner, owner.parse(userId));
  return db()
    .select(weightFields)
    .from(weights)
    .where(filter)
    .orderBy(weights.date, weights.id);
}

export async function addWeight(
  userId: string,
  input: unknown,
): Promise<Weight> {
  const row = {
    userId: owner.parse(userId),
    ...weightInput.parse(input),
    id: randomUUID(),
  };
  const [weight] = await db()
    .insert(weights)
    .values(row)
    .returning(weightFields);
  return weight;
}
