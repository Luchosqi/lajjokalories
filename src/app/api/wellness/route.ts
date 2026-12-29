import { getUserId } from "@/server/identity";
import { HttpError, json, privateHandler } from "@/server/http/private";
import { readWellness, writeWellness } from "@/server/wellness";
import { body } from "@/server/wellness/body";

export const GET = privateHandler(getUserId, async (request, userId) => {
  const params = new URL(request.url).searchParams;
  if (params.size !== 1) throw new HttpError(400);
  return json(await readWellness(userId, params.get("date")));
});

export const POST = privateHandler(getUserId, async (request, userId) =>
  json(await writeWellness(userId, await body(request))),
);
