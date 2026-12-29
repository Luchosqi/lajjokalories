import fs from "node:fs";
import { createHash } from "node:crypto";
import postgres from "postgres";

const password = process.env.APP_PASSWORD;
if (!/^[a-f0-9]{64}$/.test(password ?? ""))
  throw Error("APP_PASSWORD inválida");
const sql = postgres({
  host: "db",
  database: "lk",
  username: "postgres",
  password: process.env.POSTGRES_PASSWORD,
  max: 1,
  onnotice() {},
});

async function migrate(tx) {
  await tx`SELECT pg_advisory_xact_lock(725810)`;
  await tx`REVOKE CREATE ON SCHEMA public FROM PUBLIC`;
  await tx`REVOKE TEMP ON DATABASE lk FROM PUBLIC`;
  await tx`CREATE SCHEMA IF NOT EXISTS ops`;
  await tx`CREATE TABLE IF NOT EXISTS ops.history (
    filename text PRIMARY KEY, digest text NOT NULL, applied_at timestamptz DEFAULT now()
  )`;
  const history =
    await tx`SELECT * FROM ops.history ORDER BY filename COLLATE "C"`;
  const files = fs
    .readdirSync("/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort();
  if (!files.length || history.length > files.length)
    throw Error("Faltan migraciones");
  for (const [index, name] of files.entries()) {
    if (!/^[0-9]+[-_][\w-]+\.sql$/.test(name)) throw Error("Nombre inválido");
    const source = fs.readFileSync("/migrations/" + name, "utf8");
    const digest = createHash("sha256").update(source).digest("hex");
    if (history[index]) {
      if (history[index].filename !== name || history[index].digest !== digest)
        throw Error("Historial modificado");
      continue;
    }
    // The repository wraps each migration in BEGIN/COMMIT. Own that boundary here.
    const body = source
      .replace(/^\s*BEGIN\s*;/i, "")
      .replace(/COMMIT\s*;\s*$/i, "");
    if (
      /(?:^|;)\s*(?:BEGIN|START TRANSACTION|COMMIT|END|ROLLBACK|ABORT)\s*(?:;|$)/im.test(
        body,
      )
    )
      throw Error("Control de transacción interno");
    console.log("Aplicando", name);
    await tx.unsafe(body).simple();
    await tx`INSERT INTO ops.history(filename,digest) VALUES (${name},${digest})`;
  }
  const [role] = await tx`SELECT 1 FROM pg_roles WHERE rolname='lk_app'`;
  if (!role) await tx`CREATE ROLE lk_app LOGIN`;
  // Only validated hex can reach this utility statement (no bind parameters).
  await tx.unsafe("ALTER ROLE lk_app PASSWORD '" + password + "'");
  await tx`GRANT USAGE ON SCHEMA public TO lk_app`;
  await tx`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO lk_app`;
  await tx`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO lk_app`;
  console.log("Migraciones pendientes:", files.length - history.length);
}

sql
  .begin(migrate)
  .catch((error) => {
    console.error("Migración fallida", error.code ?? error.message);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
