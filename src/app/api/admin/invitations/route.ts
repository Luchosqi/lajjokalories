import { getUserId } from "@/server/identity";
import { adminInvitations } from "@/server/management/invitations";

export const POST = adminInvitations(getUserId);
