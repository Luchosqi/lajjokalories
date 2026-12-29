import * as records from "../records";
import {
  privateHandler,
  json,
  limitedBody,
  HttpError,
  type Session,
} from "./private";
export async function jsonInput(request: Request, limit = 8192) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new HttpError(415);
  const bytes = await limitedBody(request, limit);
  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ) as unknown;
  } catch {
    throw new HttpError(400);
  }
}
export function recordHandlers(session: Session, store = records) {
  return {
    meals: privateHandler(session, async (req, user) => {
      const params = new URL(req.url).searchParams;
      switch (req.method) {
        case "GET":
          return json(await store.listMeals(user, params.get("date") ?? ""));
        case "POST":
          return json(await store.addMeal(user, await jsonInput(req)), 201);
        case "PATCH": {
          const meal = await store.updateMeal(
            user,
            params.get("id") ?? "",
            await jsonInput(req),
          );
          if (!meal) throw new HttpError(404);
          return json(meal);
        }
        case "DELETE":
          if (!(await store.deleteMeal(user, params.get("id") ?? "")))
            throw new HttpError(404);
          return json({ deleted: true });
        default:
          throw new HttpError(405);
      }
    }),
    weights: privateHandler(session, async (req, user) => {
      if (req.method === "GET") return json(await store.listWeights(user));
      if (req.method === "POST")
        return json(await store.addWeight(user, await jsonInput(req)), 201);
      throw new HttpError(405);
    }),
  };
}
