import { getUserId } from "@/server/identity";
import {
  HttpError,
  json,
  limitedBody,
  privateHandler,
} from "@/server/http/private";
import { readTracking, writeTracking } from "@/server/tracking";

export const GET = privateHandler(getUserId, async (request, userId) => {
  const params = new URL(request.url).searchParams;
  if (params.size !== 1) throw new HttpError(400);
  return json(await readTracking(userId, params.get("date")));
});

export const POST = privateHandler(getUserId, async (request, userId) => {
  if (new URL(request.url).searchParams.size) throw new HttpError(400);
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new HttpError(415);
  const bytes = await limitedBody(request, 8192);
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new HttpError(400);
  }
  await writeTracking(userId, input);
  return json({ ok: true });
});
