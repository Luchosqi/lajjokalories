import { createHash, randomBytes } from "node:crypto";
import { and, eq, getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";
import { HttpError } from "../http/private";
import { db } from "../records/db";
import { connections, days, settings } from "./schema";

const civil = z.iso.date().refine((s) => !s.startsWith("0000"));
export const preferences = z.strictObject({
  age: z.int().min(19).max(78),
  sex: z.enum(["M", "F"]),
  pal: z.number().min(1.4).max(2.5),
  kg: z.number().min(30).max(300),
  cm: z.number().min(120).max(230),
});
const metrics = z.strictObject({
  activeKcal: z.number().min(0).max(20000),
  steps: z.int().min(0).max(200000),
  sleepMinutes: z.int().min(0).max(1440),
});
const daily = z
  .strictObject({
    activeKcal: metrics.shape.activeKcal.nullable(),
    steps: metrics.shape.steps.nullable(),
    sleepMinutes: metrics.shape.sleepMinutes.nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);
const sync = metrics
  .partial()
  .extend({ date: civil })
  .refine((value) => Object.keys(value).length > 1);
const command = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("settings"), settings: preferences }),
  z.strictObject({ kind: z.literal("daily"), date: civil, daily }),
  z.strictObject({ kind: z.literal("connect") }),
  z.strictObject({ kind: z.literal("revoke") }),
]);
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
const { userId: owner, ...fields } = getTableColumns(settings);
const { userId: dayOwner, date: day, ...values } = getTableColumns(days);

export async function readWellness(userId: string, input: unknown) {
  const date = civil.parse(input);
  const database = db();
  const [[profile], [entry], [linked]] = await Promise.all([
    database.select(fields).from(settings).where(eq(owner, userId)),
    database
      .select(values)
      .from(days)
      .where(and(eq(dayOwner, userId), eq(day, date))),
    database
      .select({ id: connections.userId })
      .from(connections)
      .where(eq(connections.userId, userId)),
  ]);
  return {
    settings: profile ?? null,
    daily: entry ?? { activeKcal: null, steps: null, sleepMinutes: null },
    connected: !!linked,
  };
}

function saveDay(
  database: ReturnType<typeof db>,
  userId: string,
  date: string,
  patch: z.infer<typeof daily>,
) {
  return database
    .insert(days)
    .values({ userId, date, ...patch })
    .onConflictDoUpdate({ target: [dayOwner, day], set: patch });
}

export async function writeWellness(userId: string, input: unknown) {
  const action = command.parse(input);
  switch (action.kind) {
    case "settings":
      await db()
        .insert(settings)
        .values({ userId, ...action.settings })
        .onConflictDoUpdate({ target: owner, set: action.settings });
      break;
    case "daily":
      await saveDay(db(), userId, action.date, action.daily);
      break;
    case "connect": {
      const token = randomBytes(32).toString("base64url");
      const hash = digest(token);
      await db()
        .insert(connections)
        .values({ userId, digest: hash })
        .onConflictDoUpdate({
          target: connections.userId,
          set: { digest: hash, writes: 0, windowStart: sql`now()` },
        });
      return { token };
    }
    case "revoke":
      await db().delete(connections).where(eq(connections.userId, userId));
      break;
  }
  return { ok: true };
}

export async function syncWellness(token: string, input: unknown) {
  const { date, ...patch } = sync.parse(input);
  await db().transaction(async (tx) => {
    // Hold the credential lock through the write so revocation cannot race it.
    const [link] = await tx
      .select({
        userId: connections.userId,
        writes: connections.writes,
        reset: sql<boolean>`${connections.windowStart} <= now() - interval '1 minute'`,
      })
      .from(connections)
      .where(eq(connections.digest, digest(token)))
      .for("update");
    if (!link) throw new HttpError(401);
    if (!link.reset && link.writes >= 60) throw new HttpError(429);
    await tx
      .update(connections)
      .set(
        link.reset
          ? { windowStart: sql`now()`, writes: 1 }
          : { writes: link.writes + 1 },
      )
      .where(eq(connections.userId, link.userId));
    await saveDay(tx, link.userId, date, patch);
  });
}
