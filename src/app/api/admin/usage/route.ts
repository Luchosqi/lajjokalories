import { getUserId } from "@/server/identity";
import { adminUsage } from "@/server/quota/http";

export const GET = adminUsage(getUserId);
