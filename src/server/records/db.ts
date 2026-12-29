import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

let client: ReturnType<typeof postgres> | undefined;
let database: PostgresJsDatabase | undefined;

export function db() {
  if (!database) {
    const url = process.env.DATABASE_URL;
    if (!url?.trim()) throw new Error("Falta DATABASE_URL");
    client = postgres(url, { max: 5, idle_timeout: 20 });
    database = drizzle(client);
  }
  return database;
}

export async function closeRecords() {
  const active = client;
  database = undefined;
  client = undefined;
  await active?.end();
}
