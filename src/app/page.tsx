import { headers } from "next/headers";
import { getUserId } from "@/server/identity";
import { Account } from "./account";
import Diary from "./diary";
export const dynamic = "force-dynamic";
export default async function Page() {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago",
  }).format(new Date());
  if (!process.env.DATABASE_URL && process.env.NODE_ENV === "development")
    return <Diary today={today} demo />;
  if (!process.env.BETTER_AUTH_URL)
    return <main>El servicio aún no está configurado.</main>;
  const id = await getUserId(
    new Request(process.env.BETTER_AUTH_URL, { headers: await headers() }),
  );
  if (!id) return <Account />;
  return (
    <Diary today={today} admin={id === process.env.ADMIN_USER_ID?.trim()} />
  );
}
