import { getUserId } from "@/server/identity";
import { productHandler } from "@/server/products";

export const GET = productHandler(getUserId);
