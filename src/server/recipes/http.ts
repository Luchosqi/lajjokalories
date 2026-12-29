import { privateHandler, json, HttpError, type Session } from "../http/private";
import { jsonInput } from "../http/records";
import { addRecipe, deleteRecipe, listRecipes } from "./index";

export function recipeHandler(session: Session) {
  return privateHandler(session, async (req, user) => {
    switch (req.method) {
      case "GET":
        return json(await listRecipes(user));
      case "POST":
        return json(
          await addRecipe(user, await jsonInput(req, 128 * 1024)),
          201,
        );
      case "DELETE": {
        const id = new URL(req.url).searchParams.get("id") ?? "";
        if (!(await deleteRecipe(user, id))) throw new HttpError(404);
        return json({ deleted: true });
      }
      default:
        throw new HttpError(405);
    }
  });
}
