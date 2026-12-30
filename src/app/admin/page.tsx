import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { getUserId } from "@/server/identity";
import { privateBeta } from "@/server/identity/beta";
import { UsagePanel } from "../tracking";
import { Invite } from "./invite";
import { appPath } from "@/paths";
export default async function Admin() {
  const incoming = await headers();
  const base = process.env.BETTER_AUTH_URL,
    admin = process.env.ADMIN_USER_ID?.trim();
  if (
    !base ||
    !admin ||
    (await getUserId(new Request(base, { headers: incoming }))) !== admin
  )
    notFound();
  return (
    <main>
      <a href={appPath("/diario")}>← Volver al diario</a>
      <h1>Administración</h1>
      <div className="grid">
        {privateBeta() ? (
          <p>Beta privada. Las altas están cerradas.</p>
        ) : (
          <Invite />
        )}
        <UsagePanel admin />
      </div>
    </main>
  );
}
