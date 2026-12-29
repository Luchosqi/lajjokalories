import { getUserId } from "@/server/identity";
import { compositionHandler } from "@/server/composition";
const handler = compositionHandler(getUserId);
export { handler as GET, handler as POST, handler as DELETE };
