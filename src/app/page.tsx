import { headers } from "next/headers";
import { getUserId } from "@/server/identity";
import { privateBeta } from "@/server/identity/beta";
import { Account } from "./account";
import Diary from "./diary";
import { Landing } from "./landing/landing";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago",
  }).format(new Date());
  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
  if (
    !DATABASE_URL ||
    !BETTER_AUTH_URL ||
    (BETTER_AUTH_SECRET?.length ?? 0) < 32
  ) {
    if (
      process.env.NODE_ENV === "development" &&
      (await searchParams).demo === "1"
    )
      return <Diary today={today} demo />;
    return privateBeta() ? <Account status="unavailable" closed /> : <Landing />;
  }
  let id: string | null;
  try {
    id = await getUserId(
      new Request(BETTER_AUTH_URL, { headers: await headers() }),
    );
  } catch {
    return <Account status="unavailable" />;
  }
  if (!id) return privateBeta() ? <Account closed /> : <Landing />;
  return (
    <Diary today={today} admin={id === process.env.ADMIN_USER_ID?.trim()} />
  );
}
