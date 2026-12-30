import { headers } from "next/headers";
import { getUserId } from "@/server/identity";

export async function pageSession() {
  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env;
  if (
    !DATABASE_URL ||
    !BETTER_AUTH_URL ||
    (BETTER_AUTH_SECRET?.length ?? 0) < 32
  )
    return {
      status: process.env.NODE_ENV === "development" ? "demo" : "unavailable",
    } as const;
  const incoming = await headers();
  if (!incoming.has("cookie"))
    return { status: "ready", userId: null } as const;
  try {
    const userId = await getUserId(
      new Request(BETTER_AUTH_URL, { headers: incoming }),
    );
    return { status: "ready", userId } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
}
