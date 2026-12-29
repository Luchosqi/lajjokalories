import { handleAuth } from "@/server/identity";
export const runtime = "nodejs";
export const GET = handleAuth;
export const POST = handleAuth;
