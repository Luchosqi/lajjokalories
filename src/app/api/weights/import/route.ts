import { getUserId } from "@/server/identity";
import { importHandler } from "@/server/imports";

export const POST = importHandler(getUserId);
