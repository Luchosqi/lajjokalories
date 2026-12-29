import { getUserId } from "@/server/identity";
import { recipeHandler } from "@/server/recipes/http";

const recipes = recipeHandler(getUserId);
export { recipes as GET, recipes as POST, recipes as DELETE };
