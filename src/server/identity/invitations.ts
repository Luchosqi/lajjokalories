import { createHash, randomBytes } from "node:crypto";
import type { Sql } from "postgres";
import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));
export function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function issueInvitation(sql: Sql, address: string) {
  const email = emailSchema.parse(address);
  const token = randomBytes(32).toString("base64url");
  await sql`INSERT INTO identity_invitation(email,digest,expires_at)
VALUES (${email},${digest(token)},now()+interval '24 hours')
ON CONFLICT(email) DO UPDATE SET digest=excluded.digest, expires_at=excluded.expires_at, consumed_at=null`;
  return token;
}
