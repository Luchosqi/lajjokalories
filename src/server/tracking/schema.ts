import {
  date,
  doublePrecision,
  integer,
  pgTable,
  text,
  uuid,
  primaryKey,
} from "drizzle-orm/pg-core";

const nutrition = () => ({
  name: text().notNull(),
  kcal: doublePrecision().notNull(),
  protein: doublePrecision().notNull(),
  carbs: doublePrecision().notNull(),
  fat: doublePrecision().notNull(),
});

export const profiles = pgTable("tracking_profiles", {
  userId: text("user_id").primaryKey(),
  ...nutrition(),
  heightCm: doublePrecision("height_cm").notNull(),
  targetKg: doublePrecision("target_kg").notNull(),
});

export const water = pgTable(
  "tracking_water",
  {
    userId: text("user_id").notNull(),
    date: date({ mode: "string" }).notNull(),
    waterMl: integer("water_ml").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const favorites = pgTable("tracking_favorites", {
  userId: text("user_id").notNull(),
  id: uuid().primaryKey(),
  ...nutrition(),
});
