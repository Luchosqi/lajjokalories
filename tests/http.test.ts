import test from "node:test";
import assert from "node:assert/strict";
import { recordHandlers } from "../src/server/http/records";
import * as records from "../src/server/records";
const origin = "https://app.example";
process.env.BETTER_AUTH_URL = origin;
const url = origin + "/api/weights?userId=otro";
const post = (body: string, source = origin) =>
  new Request(url, {
    method: "POST",
    body,
    headers: { origin: source, "content-type": "application/json" },
  });
const handlers = recordHandlers(async () => "titular");
test("rechaza sesiones ausentes y escrituras de otro origen", async () => {
  assert.equal(
    (await recordHandlers(async () => null).weights(new Request(url))).status,
    401,
  );
  assert.equal(
    (await handlers.weights(post("{}", "https://other.example"))).status,
    403,
  );
});
test("rechaza JSON inválido, cuerpos grandes y titular inyectado", async () => {
  for (const [data, status] of [
    ["{", 400],
    ["x".repeat(8193), 413],
    [JSON.stringify({ userId: "otro", date: "2026-01-01", kg: 80 }), 400],
  ] as const) {
    assert.equal((await handlers.weights(post(data))).status, status);
  }
});
test("usa la sesión e impide que la respuesta se guarde en caché", async () => {
  let seen = "";
  const api = recordHandlers(async () => "titular", {
    ...records,
    listWeights: async (user) => {
      seen = user;
      return [];
    },
  });
  const res = await api.weights(new Request(url));
  assert.equal(res.status, 200);
  assert.equal(seen, "titular");
  assert.equal(res.headers.get("cache-control"), "private, no-store");
});
test("un error interno no revela detalles de la base", async () => {
  const api = recordHandlers(async () => {
    throw new Error("detalle privado");
  });
  const res = await api.meals(new Request(url));
  assert.equal(res.status, 500);
  assert.doesNotMatch(await res.text(), /detalle privado/);
});
