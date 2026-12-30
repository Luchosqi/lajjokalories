import { redirect } from "next/navigation";
import { Landing } from "./landing/landing";
import { pageSession } from "./page-session";

export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const session = await pageSession();
  if (session.status === "demo" && (await searchParams).demo === "1")
    redirect("/diario?demo=1");
  return <Landing signedIn={Boolean(session.userId)} />;
}
