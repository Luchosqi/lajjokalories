import postgres from "postgres";
import { issueInvitation } from "./invitations";

async function main() {
  if (!process.env.DATABASE_URL || !process.argv[2]) throw new Error();
  const sql = postgres(process.env.DATABASE_URL, { max: 1 });
  try {
    process.stdout.write((await issueInvitation(sql, process.argv[2])) + "\n");
  } finally {
    await sql.end();
  }
}
main().catch(() => {
  console.error(
    "No se pudo emitir la invitación. Revisa DATABASE_URL, la migración y el correo.",
  );
  process.exitCode = 1;
});
