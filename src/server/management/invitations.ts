import postgres from "postgres";
import { z } from "zod";
import {
  HttpError,
  json,
  limitedBody,
  privateHandler,
  type Session,
} from "../http/private";
import { emailSchema, issueInvitation } from "../identity/invitations";
import { privateBeta } from "../identity/beta";

const input = z.strictObject({ email: emailSchema });

let pool: postgres.Sql | undefined;
async function admit(sql: postgres.Sql, admin: string) {
  const [row] = await sql`
    INSERT INTO identity_limit AS l (bucket, hits, expires_at)
    VALUES (${"admin-invitations:" + admin}, 1, now() + interval '1 minute')
    ON CONFLICT (bucket) DO UPDATE SET
      hits = CASE WHEN l.expires_at <= now() THEN 1 ELSE l.hits + 1 END,
      expires_at = CASE WHEN l.expires_at <= now() THEN excluded.expires_at ELSE l.expires_at END
    WHERE l.expires_at <= now() OR l.hits < 10
    RETURNING hits
  `;
  return !!row;
}

export function adminInvitations(session: Session) {
  return privateHandler(session, async (request, userId) => {
    const admin = process.env.ADMIN_USER_ID?.trim();
    if (privateBeta() || !admin || userId !== admin) throw new HttpError(403);
    const url = process.env.DATABASE_URL;
    if (!url?.trim()) throw new HttpError(503);
    const client = (pool ??= postgres(url, { max: 2, idle_timeout: 1 }));
    if (!(await admit(client, admin))) throw new HttpError(429);
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      throw new HttpError(415);
    const bytes = await limitedBody(request, 2048);
    let body: unknown;
    try {
      body = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
    } catch {
      throw new HttpError(400);
    }
    const { email } = input.parse(body);
    return json({ invitation: await issueInvitation(client, email) }, 201);
  });
}
