import { and, desc, eq, getTableColumns } from "drizzle-orm";
import {
  pgTable,
  date,
  doublePrecision,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { z } from "zod";
import { db } from "./records/db";
import { HttpError, json, privateHandler, type Session } from "./http/private";
import { body } from "./wellness/body";
export const measurements = pgTable("body_measurements", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  date: date({ mode: "string" }).notNull(),
  source: text().notNull(),
  waistCm: doublePrecision("waist_cm"),
  bodyFatPct: doublePrecision("body_fat_pct"),
  muscleKg: doublePrecision("muscle_kg"),
  visceralFat: doublePrecision("visceral_fat"),
});
export const { userId: owner, ...measurementFields } =
  getTableColumns(measurements);
const quantity = z.number().positive().max(500).nullish();
const input = z
  .strictObject({
    date: z.iso.date().refine((d) => !d.startsWith("0000")),
    source: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .refine((x) => !x.includes("\0") && x.isWellFormed()),
    waistCm: quantity,
    bodyFatPct: z.number().positive().lt(100).nullish(),
    muscleKg: quantity,
    visceralFat: z.number().min(0).max(100).nullish(),
  })
  .refine((m) =>
    [m.waistCm, m.bodyFatPct, m.muscleKg, m.visceralFat].some((v) => v != null),
  );
export function compositionHandler(session: Session) {
  return privateHandler(session, async (req, userId) => {
    const mine = eq(owner, userId);
    const params = new URL(req.url).searchParams;
    if (req.method === "GET" && !params.size)
      return json(
        await db()
          .select(measurementFields)
          .from(measurements)
          .where(mine)
          .orderBy(desc(measurements.date), desc(measurements.id)),
      );
    if (req.method === "POST") {
      const data = input.parse(await body(req));
      const [row] = await db()
        .insert(measurements)
        .values({ ...data, userId })
        .returning(measurementFields);
      return json(row, 201);
    }
    if (req.method === "DELETE" && params.size === 1) {
      const id = z.uuid().parse(params.get("id"));
      const removed = await db()
        .delete(measurements)
        .where(and(mine, eq(measurements.id, id)))
        .returning({ id: measurements.id });
      if (!removed.length) throw new HttpError(404);
      return json({ deleted: true });
    }
    throw new HttpError(400);
  });
}
