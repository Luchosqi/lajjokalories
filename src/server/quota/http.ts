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
    const mime = request.headers
      .get("content-type")
      ?.split(";")[0]
      .trim()
      .toLowerCase();
    const text = mime === "text/plain";
    const label = request.headers.get("x-photo-kind") === "label";
    if (
      request.headers.get(text ? "x-text-consent" : "x-photo-consent") !== "yes"
    )
      throw new HttpError(403);
    if (!text && mime !== "image/jpeg") throw new HttpError(415);
    let input: string | Buffer;
    if (text) {
      const bytes = await limitedBody(request, 3200);
      try {
        input = new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim();
      } catch {
        throw new HttpError(400);
      }
      if (!input || input.length > 800 || label || input.includes("\0"))
        throw new HttpError(400);
    } else {
      input = await limitedBody(request, 4 * 1024 ** 2);
      if (input.toString("hex", 0, 3) !== "ffd8ff") throw new HttpError(400);
    }
    const ticket = await reserve(userId);
    if (!ticket) throw new HttpError(429);
    let result: MealAnalysis;
    try {
      result = await analyze(input, label);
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
