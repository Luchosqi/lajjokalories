import { sql } from "drizzle-orm";
import { z } from "zod";
import {
  HttpError,
  json,
  limitedBody,
  privateHandler,
  type Session,
} from "../http/private";
import { db } from "../records/db";

const batch = z.strictObject({
  weights: z
    .array(
      z.strictObject({
        date: z.iso.date().refine((date) => !date.startsWith("0000")),
        kg: z.number().positive(),
      }),
    )
    .min(1)
    .max(500),
});

async function insert(user: string, rows: z.infer<typeof batch>["weights"]) {
  // The snapshot includes prior manual entries. The partial unique index
  // arbitrates conflicts within this batch and between simultaneous imports.
  const result = await db().execute(sql`
    INSERT INTO diary_weights (id, user_id, date, kg, imported)
    SELECT gen_random_uuid(), ${user}, r.date, r.kg, true
    FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS r(date date, kg double precision)
    WHERE NOT EXISTS (
      SELECT 1 FROM diary_weights w
      WHERE w.user_id = ${user} AND w.date = r.date AND w.kg = r.kg
    )
    ORDER BY r.date, r.kg
    ON CONFLICT (user_id, date, kg) WHERE imported DO NOTHING
    RETURNING id
  `);
  return result.length;
}

export function importHandler(session: Session, save = insert) {
  return privateHandler(session, async (request, user) => {
    if (request.method !== "POST") throw new HttpError(405);
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      throw new HttpError(415);
    const bytes = await limitedBody(request, 64 * 1024);
    let input: unknown;
    try {
      input = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
    } catch {
      throw new HttpError(400);
    }
    const { weights } = batch.parse(input);
    const inserted = await save(user, weights);
    return json({ inserted, skipped: weights.length - inserted });
  });
}
