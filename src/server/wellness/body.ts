import { HttpError, limitedBody } from "../http/private";

export async function body(request: Request): Promise<unknown> {
  if (new URL(request.url).searchParams.size) throw new HttpError(400);
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    throw new HttpError(415);
  const bytes = await limitedBody(request, 4096);
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new HttpError(400);
  }
}
