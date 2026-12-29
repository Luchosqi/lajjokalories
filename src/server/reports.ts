import { sql } from "drizzle-orm";
import { z } from "zod";
import { privateHandler, HttpError, json, type Session } from "./http/private";
import { db } from "./records/db";
export function reportHandler(session: Session) {
  return privateHandler(session, async (req, id) => {
    const query = new URL(req.url).searchParams;
    if (query.size !== 1) throw new HttpError(400);
    const end = z.iso
      .date()
      .refine((x) => x >= "0001-01-14")
      .parse(query.get("end"));
    const days = await db().execute(sql`
 WITH dates AS (SELECT ${end}::date-i AS day FROM generate_series(0,13) AS i),
 meals AS (SELECT date,count(*)::int AS meals,sum(kcal) AS kcal,sum(protein) AS protein
 FROM diary_meals WHERE user_id=${id} AND date BETWEEN ${end}::date-13 AND ${end}::date GROUP BY date)
 SELECT d.day::text AS date,coalesce(m.meals,0) AS meals,m.kcal,m.protein,w.water_ml AS "waterMl",
 a.steps,a.active_kcal AS "activeKcal",a.sleep_minutes AS "sleepMinutes"
 FROM dates d LEFT JOIN meals m ON d.day=m.date
 LEFT JOIN tracking_water w ON w.user_id=${id} AND w.date=d.day
 LEFT JOIN wellness_daily a ON a.user_id=${id} AND a.date=d.day ORDER BY d.day`);
    return json({ days });
  });
}
