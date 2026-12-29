import { reportHandler } from "@/server/reports";
import { getUserId } from "@/server/identity";
export const GET = reportHandler(getUserId);
