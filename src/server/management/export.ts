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
        return {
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
