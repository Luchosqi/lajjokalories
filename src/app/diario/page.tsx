import { redirect } from "next/navigation";
import Diary from "../diary";
import { pageSession } from "../page-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi diario · LajjoKalories" };

export default async function DiaryPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const session = await pageSession();
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago",
  }).format(new Date());
  if (session.status === "demo" && (await searchParams).demo === "1")
    return <Diary today={today} demo />;
  if (!session.userId) redirect("/acceso");
  return (
    <Diary
      today={today}
      admin={session.userId === process.env.ADMIN_USER_ID?.trim()}
    />
  );
}
