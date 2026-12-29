import { preferences } from "../wellness";
import { settings } from "../wellness/schema";
import { randomUUID } from "node:crypto";
import { and, eq, getTableColumns } from "drizzle-orm";
import { z } from "zod";
import { db } from "../records/db";
import { favorites, profiles, water } from "./schema";

const owner = z
  .string()
  .regex(/\S/)
  .refine((s) => s.isWellFormed() && !s.includes("\0"));
const dateSchema = z.iso.date().refine((s) => !s.startsWith("0000"));
const name = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine((s) => s.isWellFormed() && !s.includes("\0"));
const amount = z.number().nonnegative();
const meal = z.strictObject({
  name,
  kcal: amount,
  protein: amount,
  carbs: amount,
  fat: amount,
});
const positive = z.number().positive();
const profile = meal.extend({
  kcal: positive,
  heightCm: positive,
  targetKg: positive.nullable(),
});
const command = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("profile"),
    settings: preferences.optional(),
    profile,
  }),
  z.strictObject({
    kind: z.literal("water"),
    date: dateSchema,
    waterMl: z.int32().nonnegative(),
  }),
  z.strictObject({ kind: z.literal("favorite"), meal }),
  z.strictObject({ kind: z.literal("remove"), id: z.uuid() }),
]);

const { userId: profileOwner, ...profileFields } = getTableColumns(profiles);
const { userId: favoriteOwner, ...favoriteFields } = getTableColumns(favorites);

export async function readTracking(userId: string, input: unknown) {
  owner.parse(userId);
  const date = dateSchema.parse(input);
  const database = db();
  const [[profile], [daily], saved] = await Promise.all([
    database
      .select(profileFields)
      .from(profiles)
      .where(eq(profileOwner, userId)),
    database
      .select({ waterMl: water.waterMl })
      .from(water)
      .where(and(eq(water.userId, userId), eq(water.date, date))),
    database
      .select(favoriteFields)
      .from(favorites)
      .where(eq(favoriteOwner, userId))
      .orderBy(favorites.name, favorites.id),
  ]);
  return {
    profile: profile ?? null,
    waterMl: daily?.waterMl ?? 0,
    favorites: saved,
  };
}

export async function writeTracking(userId: string, input: unknown) {
  owner.parse(userId);
  const action = command.parse(input);
  switch (action.kind) {
    case "profile":
      await db().transaction(async (tx) => {
        await tx
          .insert(profiles)
          .values({ userId, ...action.profile })
          .onConflictDoUpdate({ target: profileOwner, set: action.profile });
        if (action.settings)
          await tx
            .insert(settings)
            .values({ userId, ...action.settings })
            .onConflictDoUpdate({
              target: settings.userId,
              set: action.settings,
            });
      });
      break;
    case "water":
      await db()
        .insert(water)
        .values({ userId, date: action.date, waterMl: action.waterMl })
        .onConflictDoUpdate({
          target: [water.userId, water.date],
          set: { waterMl: action.waterMl },
        });
      break;
    case "favorite":
      await db()
        .insert(favorites)
        .values({ userId, id: randomUUID(), ...action.meal });
      break;
    case "remove":
      await db()
        .delete(favorites)
        .where(and(eq(favoriteOwner, userId), eq(favorites.id, action.id)));
      break;
  }
}
