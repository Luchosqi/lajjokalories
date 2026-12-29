import {
  HttpError,
  json,
  limitedBody,
  privateHandler,
  type Session,
} from "../http/private";
import { analyzeMeal, VisionError, type MealAnalysis } from "../vision";
import { reserve, settle, totals, usage } from "./index";

export function visionHandlers(session: Session, analyze = analyzeMeal) {
  const GET = privateHandler(session, async (_, userId) =>
    json(await usage(userId)),
  );
  const POST = privateHandler(session, async (request, userId) => {
    if (request.headers.get("x-photo-consent") !== "yes")
      throw new HttpError(403);
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "image/jpeg"
    )
      throw new HttpError(415);
    const image = await limitedBody(request, 4 * 1024 ** 2);
    if (image.toString("hex", 0, 3) !== "ffd8ff") throw new HttpError(400);

    const ticket = await reserve(userId);
    if (!ticket) throw new HttpError(429);
    let result: MealAnalysis;
    try {
      result = await analyze(image);
    } catch (error) {
      const failure = error instanceof VisionError ? error : null;
      if (
        failure?.code === "invalid_image" ||
        failure?.code === "missing_key"
      ) {
        await settle(ticket, "unsent");
        throw new HttpError(failure.code === "invalid_image" ? 400 : 503);
      }
      await settle(ticket, failure?.costUsd ?? null);
      throw new HttpError(failure?.code === "timeout" ? 504 : 502);
    }
    await settle(ticket, result.costUsd);
    return json({ meal: result.meal, questions: result.questions });
  });
  return { GET, POST };
}

export function adminUsage(session: Session) {
  return privateHandler(session, async (_, userId) => {
    const admin = process.env.ADMIN_USER_ID?.trim();
    if (!admin || userId !== admin) throw new HttpError(403);
    return json(await totals());
  });
}
