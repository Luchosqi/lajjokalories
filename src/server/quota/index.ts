import { sql } from "drizzle-orm";
import { db } from "../records/db";

const limit = 10;
const today = sql`(statement_timestamp() AT TIME ZONE 'America/Santiago')::date`;

function budget() {
  const value = process.env.VISION_BUDGET_USD?.trim();
  return value && /^\d{1,8}(\.\d{1,6})?$/.test(value) ? value : "0";
}

export async function usage(userId: string) {
  const [row] = await db().execute(sql`
    SELECT used FROM vision_daily WHERE user_id = ${userId} AND day = ${today}
  `);
  return { used: Number(row?.used ?? 0), limit };
}

export async function totals() {
  const [row] = await db().execute(
    sql`SELECT spent, reserved, requests FROM vision_budget`,
  );
  return {
    spentUsd: Number(row.spent),
    reservedUsd: Number(row.reserved),
    budgetUsd: Number(budget()),
    requests: Number(row.requests),
  };
}

export async function reserve(userId: string): Promise<string | null> {
  const amount = "0.05";
  return db().transaction(async (tx) => {
    // All writers lock the same budget row before changing the daily count.
    const [available] = await tx.execute(sql`
      SELECT singleton FROM vision_budget
      WHERE spent + reserved + ${amount}::numeric <= ${budget()}::numeric
      FOR UPDATE
    `);
    if (!available) return null;

    const [ticket] = await tx.execute<{ id: string }>(sql`
      WITH admitted AS (
        INSERT INTO vision_daily (user_id, day, used) VALUES (${userId}, ${today}, 1)
        ON CONFLICT (user_id, day) DO UPDATE SET used = vision_daily.used + 1
        WHERE vision_daily.used < ${limit}
        RETURNING user_id, day
      )
      INSERT INTO vision_pending (user_id, day, amount)
      SELECT user_id, day, ${amount}::numeric FROM admitted RETURNING id
    `);
    if (!ticket) return null;
    await tx.execute(sql`
      UPDATE vision_budget SET reserved = reserved + ${amount}::numeric, requests = requests + 1
    `);
    return ticket.id;
  });
}

// Only a confirmed pre-send failure can undo a daily admission.
export async function settle(id: string, cost: number | null | "unsent") {
  const undo = cost === "unsent";
  const charge =
    typeof cost === "number" && Number.isFinite(cost) && cost >= 0
      ? String(cost)
      : null;
  await db().transaction(async (tx) => {
    const [ticket] = await tx.execute<{
      amount: string;
      user_id: string;
      day: string;
    }>(sql`
      DELETE FROM vision_pending WHERE id = ${id} RETURNING amount, user_id, day::text
    `);
    if (!ticket) return;
    await tx.execute(sql`
      UPDATE vision_budget SET reserved = reserved - ${ticket.amount}::numeric,
        spent = spent + ${undo ? "0" : (charge ?? ticket.amount)}::numeric,
        requests = requests - ${undo ? 1 : 0}
    `);
    if (undo)
      await tx.execute(sql`
      UPDATE vision_daily SET used = used - 1
      WHERE user_id = ${ticket.user_id} AND day = ${ticket.day}::date
    `);
  });
}
