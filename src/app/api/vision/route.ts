import { getUserId } from "@/server/identity";
import { visionHandlers } from "@/server/quota/http";

export const { GET, POST } = visionHandlers(getUserId);
