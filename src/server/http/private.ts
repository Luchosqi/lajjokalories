import { ZodError } from "zod";
export type Session = (request: Request) => Promise<string | null>;
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export class HttpError extends Error {
  constructor(readonly status: number) {
    super();
  }
}
export async function limitedBody(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit)
    throw new HttpError(413);
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new HttpError(413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}
export function privateHandler(
  session: Session,
  action: (request: Request, userId: string) => Promise<Response>,
) {
  return async (request: Request) => {
    try {
      if (request.method !== "GET") {
        const base = process.env.BETTER_AUTH_URL;
        if (!base || request.headers.get("origin") !== new URL(base).origin)
          throw new HttpError(403);
      }
      const userId = await session(request);
      if (!userId) throw new HttpError(401);
      return await action(request, userId);
    } catch (error) {
      const status =
        error instanceof HttpError
          ? error.status
          : error instanceof ZodError
            ? 400
            : 500;
      return json(
        {
          error:
            status >= 500 ? "Servicio no disponible" : "Solicitud rechazada",
        },
        status,
      );
    }
  };
}
