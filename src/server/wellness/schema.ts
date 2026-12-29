import {
  date,
  doublePrecision,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const settings = pgTable("wellness_settings", {
  userId: text("user_id").primaryKey(),
  age: integer().notNull(),
  sex: text().notNull(),
  pal: doublePrecision().notNull(),
  kg: doublePrecision().notNull(),
  cm: doublePrecision().notNull(),
});

export const days = pgTable(
  "wellness_daily",
  {
    userId: text("user_id").notNull(),
    date: date({ mode: "string" }).notNull(),
    activeKcal: doublePrecision("active_kcal"),
    steps: integer(),
    sleepMinutes: integer("sleep_minutes"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);

export const connections = pgTable("wellness_connections", {
  userId: text("user_id").primaryKey(),
  digest: text().notNull().unique(),
  windowStart: timestamp("window_start", { withTimezone: true })
    .defaultNow()
    .notNull(),
  writes: integer().default(0).notNull(),
});
