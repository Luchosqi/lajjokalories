import { ZodError } from "zod";
import { HttpError, json } from "@/server/http/private";
import { syncWellness } from "@/server/wellness";
import { body } from "@/server/wellness/body";

export async function POST(request: Request) {
  try {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(
      request.headers.get("authorization") ?? "",
    )?.[1];
    if (!token) throw new HttpError(401);
    await syncWellness(token, await body(request));
    return json({ ok: true });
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
          status === 500 ? "Servicio no disponible" : "Solicitud rechazada",
      },
      status,
    );
  }
}
