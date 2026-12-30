import { redirect } from "next/navigation";
import { privateBeta } from "@/server/identity/beta";
import { Account } from "../account";
import { pageSession } from "../page-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Acceso · LajjoKalories" };

export default async function AccessPage() {
  const session = await pageSession();
  if (session.userId) redirect("/diario");
  return <Account status={session.status} closed={privateBeta()} />;
}
