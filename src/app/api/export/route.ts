import { getUserId } from "@/server/identity";
import { exportData } from "@/server/management/export";

export const GET = exportData(getUserId);
