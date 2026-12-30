import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getUserId } from "@/server/identity";
import { privateBeta } from "@/server/identity/beta";
import { Account } from "../account";

export const dynamic = "force-dynamic";
export const metadata = { title: "Acceso · LajjoKalories" };

export default async function AccessPage() {
  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
  if (
    !DATABASE_URL ||
    !BETTER_AUTH_URL ||
    (BETTER_AUTH_SECRET?.length ?? 0) < 32
  )
    return (
      <Account
        status={process.env.NODE_ENV === "development" ? "demo" : "unavailable"}
      />
    );

  let userId: string | null;
  try {
    userId = await getUserId(
      new Request(BETTER_AUTH_URL, { headers: await headers() }),
    );
  } catch {
    return <Account status="unavailable" />;
  }
  // Next.js adds the configured basePath to server redirects.
  if (userId) redirect("/");
  return <Account closed={privateBeta()} />;
}
