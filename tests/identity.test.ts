import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import {
  issueInvitation,
  digest,
  emailSchema,
} from "../src/server/identity/invitations";
import { getUserId, handleAuth } from "../src/server/identity";

const origin = "https://identity.example";
const secret = () => randomBytes(32).toString("base64url");
test("la invitación se vincula al correo normalizado", () => {
  assert.equal(emailSchema.parse(" A@Example.org "), "a@example.org");
  assert.equal(emailSchema.safeParse("incorrecto").success, false);
  assert.match(digest(secret()), /^[a-f0-9]{64}$/);
});

test(
  "alta por invitación, sesión, revocación y límites",
  { skip: !process.env.IDENTITY_TEST_DATABASE_URL },
  async (t) => {
    const url = new URL(process.env.IDENTITY_TEST_DATABASE_URL!);
    assert.ok(
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && !url.search,
    );
    const schema = "test_identity_" + randomBytes(8).toString("hex");
    url.searchParams.set("search_path", schema);
    process.env.DATABASE_URL = url.href;
    process.env.BETTER_AUTH_URL = origin;
    process.env.BETTER_AUTH_SECRET = secret();
    const db = postgres(url.href, { onnotice: () => {} });
    await db`CREATE SCHEMA ${db(schema)}`;
    t.after(async () => {
      await db`DROP SCHEMA ${db(schema)} CASCADE`;
      await db.end();
    });
    await db.unsafe(await readFile("migrations/001-identity.sql", "utf8"));
    const email = "a@example.org",
      password = secret();
    const details = { email, password, name: "A" };
    const post = (
      path: string,
      body: object,
      headers: Record<string, string> = {},
    ) =>
      handleAuth(
        new Request(origin + "/lajjokalories/api/auth/" + path, {
          method: "POST",
          headers: { origin, "content-type": "application/json", ...headers },
          body: JSON.stringify(body),
        }),
      );
    const signup = (body: object) => post("sign-up/email", body);
    assert.equal((await signup(details)).status, 400);
    assert.equal((await post("sign-up/social", details)).status, 404);
    assert.equal(
      (await post("sign-up/email", details, { origin: "null" })).status,
      403,
    );
    const old = await issueInvitation(db, email);
    const invitation = await issueInvitation(db, email);
    const body = { ...details, invitation };
    process.env.PRIVATE_BETA = "1";
    try {
      assert.equal((await signup(body)).status, 403);
      assert.equal((await db`SELECT count(*)::int AS n FROM "user"`)[0].n, 0);
    } finally {
      delete process.env.PRIVATE_BETA;
    }
    assert.equal((await signup({ ...body, invitation: old })).status, 403);
    assert.equal(
      (await signup({ ...body, email: "b@example.org" })).status,
      403,
    );
    await db`UPDATE identity_invitation SET expires_at=now()`;
    assert.equal((await signup(body)).status, 403);
    await db`UPDATE identity_invitation SET expires_at=now()+interval '1 hour'`;
    // Force failure after inserting the user and verify both writes roll back.
    await db`ALTER TABLE account ADD CONSTRAINT fail_insert CHECK(false)`;
    assert.ok(!(await signup(body)).ok);
    assert.equal((await db`SELECT * FROM "user"`).length, 0);
    assert.equal(
      (await db`SELECT consumed_at FROM identity_invitation`)[0].consumed_at,
      null,
    );
    await db`ALTER TABLE account DROP CONSTRAINT fail_insert`;
    const responses = await Promise.all([signup(body), signup(body)]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 403]);
    const cookieHeader = responses
      .find((r) => r.ok)!
      .headers.get("set-cookie")!;
    for (const attr of [
      /Path=\/lajjokalories(;|$)/i,
      /lajjokalories\./,
      /HttpOnly/i,
      /Secure/i,
      /SameSite=Lax/i,
    ])
      assert.match(cookieHeader, attr);
    const cookie = cookieHeader.split(";")[0];
    const req = new Request(origin + "/lajjokalories/api/auth/get-session", {
      headers: { cookie },
    });
    const [{ id }] = await db`SELECT id FROM "user"`;
    assert.equal(await getUserId(req), id);
    assert.equal(await getUserId(new Request(origin)), null);
    assert.equal((await handleAuth(req)).status, 200);
    assert.ok((await post("sign-out", {}, { cookie })).ok);
    assert.equal(await getUserId(req), null);
    assert.ok((await post("sign-in/email", { email, password })).ok);
    await db`TRUNCATE identity_limit`;
    const attempts = await Promise.all(
      Array.from({ length: 12 }, () => signup(details)),
    );
    assert.equal(attempts.filter((r) => r.status === 429).length, 2);
    assert.equal(attempts.filter((r) => r.status === 400).length, 10);
  },
);
