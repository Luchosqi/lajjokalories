import {
  date,
  doublePrecision,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";

const common = () => ({
  id: uuid().primaryKey(),
  userId: text("user_id").notNull(),
  date: date({ mode: "string" }).notNull(),
});

export const meals = pgTable("diary_meals", {
  ...common(),
  time: text().notNull(),
  name: text().notNull(),
  kcal: doublePrecision().notNull(),
  protein: doublePrecision().notNull(),
  carbs: doublePrecision().notNull(),
  fat: doublePrecision().notNull(),
});

export const weights = pgTable("diary_weights", {
  ...common(),
  kg: doublePrecision().notNull(),
});
