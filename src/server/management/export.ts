import { measurements, measurementFields } from "../composition";
import { recipes } from "../recipes";
import { settings, days } from "../wellness/schema";
import { eq } from "drizzle-orm";
import { json, privateHandler, type Session } from "../http/private";
import { db } from "../records/db";
import { meals, weights } from "../records/schema";
import { favorites, profiles, water } from "../tracking/schema";

function nutrition(table: typeof meals | typeof profiles | typeof favorites) {
  const { name, kcal, protein, carbs, fat } = table;
  return { name, kcal, protein, carbs, fat };
}

export function exportData(session: Session) {
  return privateHandler(session, async (_, userId) => {
    const data = await db().transaction(
      async (tx) => {
        const [profile] = await tx
          .select({
            ...nutrition(profiles),
            heightCm: profiles.heightCm,
            targetKg: profiles.targetKg,
          })
          .from(profiles)
          .where(eq(profiles.userId, userId));
        const [preferences] = await tx
          .select({
            age: settings.age,
            kg: settings.kg,
            cm: settings.cm,
            pal: settings.pal,
            sex: settings.sex,
          })
          .from(settings)
          .where(eq(settings.userId, userId));
        return {
          settings: preferences ?? null,
          activity: await tx
            .select({
              date: days.date,
              activeKcal: days.activeKcal,
              steps: days.steps,
              sleepMinutes: days.sleepMinutes,
            })
            .from(days)
            .where(eq(days.userId, userId))
            .orderBy(days.date),
          recipes: await tx
            .select({
              id: recipes.id,
              name: recipes.name,
              servings: recipes.servings,
              ingredients: recipes.ingredients,
            })
            .from(recipes)
            .where(eq(recipes.userId, userId))
            .orderBy(recipes.name, recipes.id),
          measurements: await tx
            .select(measurementFields)
            .from(measurements)
            .where(eq(measurements.userId, userId))
            .orderBy(measurements.date, measurements.id),
          profile: profile ?? null,
          water: await tx
            .select({ date: water.date, waterMl: water.waterMl })
            .from(water)
            .where(eq(water.userId, userId))
            .orderBy(water.date),
          favorites: await tx
            .select({ id: favorites.id, ...nutrition(favorites) })
            .from(favorites)
            .where(eq(favorites.userId, userId))
            .orderBy(favorites.name, favorites.id),
          meals: await tx
            .select({
              id: meals.id,
              date: meals.date,
              time: meals.time,
              ...nutrition(meals),
            })
            .from(meals)
            .where(eq(meals.userId, userId))
            .orderBy(meals.date, meals.time, meals.id),
          weights: await tx
            .select({ id: weights.id, date: weights.date, kg: weights.kg })
            .from(weights)
            .where(eq(weights.userId, userId))
            .orderBy(weights.date, weights.id),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
    const response = json(data);
    response.headers.set(
      "Content-Disposition",
      'attachment; filename="lajjokalories.json"',
    );
    return response;
  });
}
