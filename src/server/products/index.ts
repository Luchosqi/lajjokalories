import { z } from "zod";
import {
  barcodeSchema,
  normalizeProduct,
  type Product,
} from "../../domain/product";
import { HttpError, json, privateHandler, type Session } from "../http/private";

const envelope = z.object({
  status: z.union([z.literal(0), z.literal(1)]),
  product: z.unknown().optional(),
});
const projectContact = "https://github.com/Luchosqi/lajjokalories";
const minute = 60_000;

async function readBody(response: Response) {
  const limit = 64 * 1024;
  if (!response.body) throw new HttpError(502);
  if (Number(response.headers.get("content-length")) > limit) {
    void response.body.cancel().catch(() => {});
    throw new HttpError(502);
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks, size);
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new HttpError(502);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
}

export function productHandler(
  session: Session,
  {
    fetcher = fetch,
    now = Date.now,
    contact = process.env.OFF_CONTACT_EMAIL || projectContact,
    timeout = 5000,
  } = {},
) {
  const cache = new Map<string, { product: Product; expires: number }>();
  const pending = new Map<string, Promise<Product>>();
  const starts: number[] = [];
  let pausedUntil = 0;

  async function lookup(code: string) {
    if (contact !== projectContact && !z.email().safeParse(contact).success)
      throw new HttpError(503);
    const start = now();
    while (starts.length && starts[0] <= start - minute) starts.shift();
    if (start < pausedUntil || starts.length >= 15) throw new HttpError(429);
    starts.push(start);
    const url = new URL(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json`,
    );
    url.searchParams.set("fields", "product_name_es,product_name,nutriments");
    url.searchParams.set("cc", "cl");
    url.searchParams.set("lc", "es");
    const signal = AbortSignal.timeout(timeout);
    let data: unknown;
    try {
      const response = await fetcher(url, {
        signal,
        cache: "no-store",
        redirect: "error",
        headers: {
          "User-Agent": `LajjoKalories/0.1.0 (${contact})`,
          Accept: "application/json",
        },
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => {});
        if (response.status === 429) {
          pausedUntil = Math.max(pausedUntil, now() + minute);
          throw new HttpError(429);
        }
        throw new HttpError(response.status === 404 ? 404 : 502);
      }
      const bytes = await readBody(response);
      data = JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      );
    } catch (error) {
      if (signal.aborted) throw new HttpError(504);
      if (error instanceof HttpError && [404, 429].includes(error.status))
        throw error;
      throw new HttpError(502);
    }
    const result = envelope.safeParse(data);
    if (!result.success) throw new HttpError(502);
    if (result.data.status === 0) throw new HttpError(404);
    const product = normalizeProduct(code, result.data.product);
    if (!product) throw new HttpError(422);
    if (cache.size >= 128) cache.delete(cache.keys().next().value!);
    cache.set(code, { product, expires: now() + 60 * minute });
    return product;
  }

  return privateHandler(session, async (request) => {
    const params = new URL(request.url).searchParams;
    if (params.size !== 1) throw new HttpError(400);
    const code = barcodeSchema.parse(params.get("barcode"));
    const hit = cache.get(code);
    let product: Product;
    if (hit && hit.expires > now()) product = hit.product;
    else {
      cache.delete(code);
      let task = pending.get(code);
      if (!task) {
        task = lookup(code).finally(() => pending.delete(code));
        pending.set(code, task);
      }
      product = await task;
    }
    const response = json(product);
    response.headers.set(
      "Link",
      `<https://world.openfoodfacts.org/product/${code}>; rel="source"; title="Open Food Facts", <https://opendatacommons.org/licenses/odbl/1-0/>; rel="license"`,
    );
    return response;
  });
}
