import test from "node:test";
import assert from "node:assert/strict";
import { productHandler } from "../src/server/products";

const auth = async () => "synthetic";
const contact = "test@example.org";
const request = (code = "7800000000001") =>
  new Request("https://example.org/api/products?barcode=" + code);
const success = () =>
  Response.json({
    status: 1,
    product: {
      product_name_es: "Prueba",
      nutriments: {
        "energy-kcal_100g": 40,
        proteins_100g: 1,
        carbohydrates_100g: 0,
        fat_100g: 4,
      },
    },
  });
test("sesión y formato antes de consultar", async () => {
  let calls = 0;
  const options = {
    contact,
    fetcher: async () => {
      calls++;
      return success();
    },
  };
  assert.equal(
    (await productHandler(async () => null, options)(request())).status,
    401,
  );
  const get = productHandler(auth, options);
  for (const code of [
    "",
    "123",
    "123456789",
    "123456789012345",
    "1234567a",
    "12345678&barcode=12345678",
    "%2012345678",
  ])
    assert.equal((await get(request(code))).status, 400);
  assert.equal(
    (await productHandler(auth, { ...options, contact: "" })(request())).status,
    503,
  );
  assert.equal(calls, 0);
});
test("consulta chilena identificada, atribución, simultaneidad y caducidad", async () => {
  let calls = 0,
    time = 0;
  const get = productHandler(auth, {
    contact,
    now: () => time,
    fetcher: async (input, init) => {
      calls++;
      const url = new URL(String(input));
      assert.equal(
        url.origin + url.pathname,
        "https://world.openfoodfacts.org/api/v2/product/7800000000001.json",
      );
      assert.equal(url.searchParams.get("cc"), "cl");
      assert.equal(url.searchParams.get("lc"), "es");
      const headers = new Headers(init?.headers);
      assert.equal(
        headers.get("user-agent"),
        "LajjoKalories/0.1.0 (test@example.org)",
      );
      assert.equal(headers.has("cookie"), false);
      return success();
    },
  });
  const [a, b] = await Promise.all([get(request()), get(request())]);
  assert.equal(b.status, 200);
  assert.deepEqual(await a.json(), {
    barcode: "7800000000001",
    name: "Prueba",
    kcal: 40,
    protein: 1,
    carbs: 0,
    fat: 4,
  });
  assert.match(a.headers.get("link")!, /Open Food Facts.*odbl/);
  assert.equal(a.headers.get("cache-control"), "private, no-store");
  await get(request());
  assert.equal(calls, 1);
  time = 3600000;
  await get(request());
  assert.equal(calls, 2);
});
test("límite móvil compartido y expulsión del primer código", async () => {
  let time = 0,
    calls = 0;
  const get = productHandler(auth, {
    contact,
    now: () => time,
    fetcher: async () => {
      calls++;
      return success();
    },
  });
  for (let i = 0; i < 129; i++) {
    if (i && i % 15 === 0) {
      time += 59999;
      assert.equal((await get(request(String(10000000 + i)))).status, 429);
      time++;
    }
    assert.equal((await get(request(String(10000000 + i)))).status, 200);
  }
  await get(request("10000000"));
  assert.equal(calls, 130);
});
test("errores externos sin filtrar detalles ni guardar fallos", async () => {
  for (const [response, status] of [
    [Response.json({ status: 0 }), 404],
    [new Response(null, { status: 404 }), 404],
    [Response.json({ status: 1, product: {} }), 422],
    [new Response("oculto"), 502],
    [new Response(" ".repeat(65536) + "{}"), 502],
    [new Response(null, { status: 503 }), 502],
    [new Response("{}", { headers: { "Content-Length": "65537" } }), 502],
  ] as const) {
    let calls = 0;
    const get = productHandler(auth, {
      contact,
      fetcher: async () => (calls++ ? success() : response),
    });
    const result = await get(request());
    assert.equal(result.status, status);
    assert.doesNotMatch(await result.text(), /oculto/);
    assert.equal((await get(request())).status, 200);
  }
});
test("pausa tras 429 y cancela al vencer el plazo", async () => {
  let calls = 0;
  const get = productHandler(auth, {
    contact,
    fetcher: async () => {
      calls++;
      return new Response(null, { status: 429 });
    },
  });
  for (const code of ["12345678", "87654321"])
    assert.equal((await get(request(code))).status, 429);
  assert.equal(calls, 1);
  const slow = productHandler(auth, {
    contact,
    timeout: 5,
    fetcher: async (_, init) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(success()), 500);
        init?.signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new Error());
        });
      }),
  });
  assert.equal((await slow(request())).status, 504);
});

test("sin correo configurado se identifica el proyecto sin enviar datos de la cuenta", async () => {
  const previous = process.env.OFF_CONTACT_EMAIL;
  try {
    delete process.env.OFF_CONTACT_EMAIL;
    const get = productHandler(auth, {
      fetcher: async (_, init) => {
        const headers = new Headers(init?.headers);
        assert.equal(
          headers.get("User-Agent"),
          "LajjoKalories/0.1.0 (https://github.com/Luchosqi/lajjokalories)",
        );
        assert.equal(headers.has("cookie"), false);
        return success();
      },
    });
    assert.equal((await get(request())).status, 200);
  } finally {
    if (previous === undefined) delete process.env.OFF_CONTACT_EMAIL;
    else process.env.OFF_CONTACT_EMAIL = previous;
  }
});
