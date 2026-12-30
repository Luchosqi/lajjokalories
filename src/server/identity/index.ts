import { basePath } from "../../paths";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { z } from "zod";
import { digest, emailSchema } from "./invitations";
import { privateBeta } from "./beta";
import * as schema from "./schema";

const signup = z.strictObject({
  email: emailSchema,
  name: z.string().trim().min(1).max(100),
  password: z.string().min(12).max(128),
  invitation: z.string().regex(/^[\w-]{43}$/),
});

function initialize() {
  const {
    DATABASE_URL,
    BETTER_AUTH_URL,
    BETTER_AUTH_SECRET: secret,
  } = process.env;
  if (!DATABASE_URL || !BETTER_AUTH_URL || !secret || secret.length < 32)
    throw new Error("Configuración de identidad incompleta");
  const url = new URL(BETTER_AUTH_URL);
  const secure = url.protocol === "https:";
  if (
    (!secure &&
      !(
        url.protocol === "http:" &&
        process.env.NODE_ENV !== "production" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
      )) ||
    url.href !== url.origin + "/"
  )
    throw new Error("BETTER_AUTH_URL debe ser un origen seguro");
  const client = postgres(DATABASE_URL, {
    max: 5,
    idle_timeout: process.env.NODE_ENV === "test" ? 1 : 20,
  });
  const db = drizzle(client);
  function authFor(connection: PostgresJsDatabase, invitedEmail?: string) {
    return betterAuth({
      baseURL: url.origin,
      basePath: basePath + "/api/auth",
      secret,
      trustedOrigins: [url.origin],
      database: drizzleAdapter(connection, { provider: "pg", schema }),
      emailAndPassword: {
        enabled: true,
        disableSignUp: !invitedEmail,
        minPasswordLength: 12,
        maxPasswordLength: 128,
      },
      databaseHooks: {
        user: {
          create: {
            before: async (user) =>
              user.email === invitedEmail ? { data: user } : false,
          },
        },
      },
      advanced: {
        cookiePrefix: "lajjokalories",
        useSecureCookies: secure,
        defaultCookieAttributes: {
          httpOnly: true,
          sameSite: "lax",
          secure,
          path: basePath,
        },
        ipAddress: { ipAddressHeaders: ["x-real-ip"] },
      },
      logger: { disabled: true },
      // Counters below are shared by all instances, including requests without an IP.
      rateLimit: { enabled: false },
    });
  }
  const auth = authFor(db);
  async function allowed(request: Request, path: string) {
    const ip = request.headers.get("x-real-ip") ?? "";
    const source = isIP(ip) ? ip : "shared";
    const bucket = createHmac("sha256", secret!)
      .update(path + "|" + source)
      .digest("hex");
    const [row] =
      await client`INSERT INTO identity_limit AS l(bucket,hits,expires_at)
VALUES(${bucket},1,now()+interval '1 minute')
ON CONFLICT(bucket) DO UPDATE SET
hits=CASE WHEN l.expires_at<=now() THEN 1 ELSE l.hits+1 END,
expires_at=CASE WHEN l.expires_at<=now() THEN excluded.expires_at ELSE l.expires_at END
RETURNING hits`;
    if (Math.random() < 0.01)
      await client`DELETE FROM identity_limit WHERE expires_at<now()`;
    return row.hits <= (path === "/api/auth/get-session" ? 120 : 10);
  }

  async function handle(request: Request) {
    // Next may strip basePath before dispatching to the route handler.
    const publicUrl = new URL(request.url);
    if (publicUrl.pathname.startsWith("/api/auth/")) {
      publicUrl.pathname = basePath + publicUrl.pathname;
      request = new Request(publicUrl, request);
    }
    if (!publicUrl.pathname.startsWith(basePath + "/")) return failure(404);
    const path = publicUrl.pathname.slice(basePath.length);
    if (path === "/api/auth/sign-up/email" && privateBeta())
      return failure(403);
    const read = request.method === "GET" && path === "/api/auth/get-session";
    if (
      !read &&
      !(
        request.method === "POST" &&
        [
          "/api/auth/sign-up/email",
          "/api/auth/sign-in/email",
          "/api/auth/sign-out",
        ].includes(path)
      )
    )
      return failure(404);
    const origin = request.headers.get("origin");
    if ((!read || origin !== null) && origin !== url.origin)
      return failure(403);
    if (
      !read &&
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      return failure(415);
    if (!(await allowed(request, path))) return failure(429);
    if (path !== "/api/auth/sign-up/email") return auth.handler(request);
    const parsed = signup.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return failure(400);
    const { invitation, ...body } = parsed.data;
    return db.transaction(async (tx) => {
      const claimed =
        await tx.execute(sql`UPDATE identity_invitation SET consumed_at=clock_timestamp()
WHERE email=${body.email} AND digest=${digest(invitation)} AND consumed_at IS NULL
AND expires_at>clock_timestamp() RETURNING email`);
      if (!claimed.length) return failure(403);
      // Only this transaction has an adapter that can insert the invited user.
      const response = await authFor(tx, body.email).api.signUpEmail({
        body,
        headers: request.headers,
        asResponse: true,
      });
      if (!response.ok) throw response;
      return response;
    });
  }
  return { auth, handle };
}

function failure(status: number) {
  return Response.json(
    { message: "Solicitud de autenticación rechazada" },
    { status },
  );
}
let instance: ReturnType<typeof initialize> | undefined;
function identity() {
  return (instance ??= initialize());
}
export async function getUserId(request: Request): Promise<string | null> {
  const session = await identity().auth.api.getSession({
    headers: request.headers,
    query: { disableRefresh: true },
  });
  return session?.user.id ?? null;
}
export async function handleAuth(request: Request): Promise<Response> {
  let response: Response;
  try {
    response = await identity().handle(request);
  } catch (error) {
    response = error instanceof Response ? error : failure(503);
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
