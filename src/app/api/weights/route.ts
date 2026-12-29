import { getUserId } from "@/server/identity";
import { recordHandlers } from "@/server/http/records";
const { weights } = recordHandlers(getUserId);
export { weights as GET, weights as POST };
