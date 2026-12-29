import { getUserId } from "@/server/identity";
import { recordHandlers } from "@/server/http/records";
const { meals } = recordHandlers(getUserId);
export { meals as GET, meals as POST, meals as PATCH, meals as DELETE };
