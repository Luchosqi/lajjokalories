import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import sharp from "sharp";
import { analyzeMeal, VisionError } from "../src/server/vision";

const photo = sharp({
  create: { width: 1600, height: 800, channels: 3, background: "green" },
})
  .withMetadata({ orientation: 6 })
  .jpeg()
  .toBuffer();
const meal = {
  name: "Pan con palta",
  portion: "Media marraqueta",
  kcal: 210,
  protein: 6,
  carbs: 30,
  fat: 7,
};
const question = {
  question: "¿Cuánta palta le pusiste?",
  options: [
    { label: "Media", kcal: 0, protein: 0, carbs: 0, fat: 0 },
    { label: "Una entera", kcal: 110, protein: 2, carbs: 3, fat: 10 },
  ],
};
const draft = { meal, questions: [question] };
function reply(
  content: unknown,
  cost: unknown = 0.001,
  finish_reason = "stop",
) {
  return Response.json({
    choices: [{ finish_reason, message: { content: JSON.stringify(content) } }],
    usage: { cost },
  });
}

function mockProvider(t: TestContext, handler: typeof fetch) {
  const previous = process.env.OPENROUTER_API_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = previous;
  });
  process.env.OPENROUTER_API_KEY = "simulada";
  return t.mock.method(globalThis, "fetch", handler);
}

test("normaliza antes de enviar y exige ZDR, modelo y esquema", async (t) => {
  const request = mockProvider(t, async () => reply(draft));
  assert.deepEqual(await analyzeMeal(await photo), {
    ...draft,
    costUsd: 0.001,
  });
  assert.equal(request.mock.callCount(), 1);
  const [url, init] = request.mock.calls[0].arguments;
  assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(init?.redirect, "error");
  assert.equal(init?.cache, "no-store");
  assert.equal(
    new Headers(init?.headers).get("Authorization"),
    "Bearer simulada",
  );
  const body = JSON.parse(String(init?.body));
  assert.equal(body.model, "google/gemini-3.1-flash-lite");
  assert.deepEqual(body.provider, {
    zdr: true,
    data_collection: "deny",
    require_parameters: true,
  });
  assert.equal(body.response_format.json_schema.strict, true);
  assert.equal(
    body.response_format.json_schema.schema.properties.questions.maxItems,
    3,
  );
  assert.match(body.messages[0].content, /español de Chile/);
  const data = body.messages[1].content[0].image_url.url;
  assert.match(data, /^data:image\/jpeg;base64,/);
  const meta = await sharp(
    Buffer.from(data.split(",")[1], "base64"),
  ).metadata();
  assert.deepEqual(
    [meta.format, meta.width, meta.height, meta.exif, meta.icc, meta.xmp],
    ["jpeg", 640, 1280, undefined, undefined, undefined],
  );
});

test("sin clave o con entrada inválida no llama al proveedor", async (t) => {
  const request = mockProvider(t, async () => reply(draft));
  for (const image of [
    Buffer.alloc(0),
    Buffer.from("<svg/>"),
    Buffer.from([255, 216, 255]),
    Buffer.alloc(10 * 1024 ** 2 + 1),
    await sharp({
      create: { width: 5001, height: 5000, channels: 3, background: "white" },
    })
      .png()
      .toBuffer(),
  ])
    await assert.rejects(analyzeMeal(image), { code: "invalid_image" });
  delete process.env.OPENROUTER_API_KEY;
  await assert.rejects(analyzeMeal(await photo), { code: "missing_key" });
  assert.equal(request.mock.callCount(), 0);
});

test("distingue costo desconocido, cero y foto sin comida", async (t) => {
  const empty = { meal: null, questions: [] };
  const costs = [null, -1, "0", 0];
  mockProvider(t, async () => reply(empty, costs.shift()));
  for (const costUsd of [null, null, null, 0])
    assert.deepEqual(await analyzeMeal(await photo), { ...empty, costUsd });
});

test("rechaza datos inconsistentes o truncados y conserva el costo", async (t) => {
  const responses = [
    reply({ ...draft, questions: Array(4).fill(question) }),
    reply({
      ...draft,
      questions: [
        {
          ...question,
          options: [
            question.options[0],
            { ...question.options[0], label: " media " },
          ],
        },
      ],
    }),
    reply({ ...draft, meal: null }),
    reply({ ...draft, meal: { ...meal, kcal: -1 } }),
    reply({ ...draft, costUsd: 0 }),
    reply(draft, 0.001, "length"),
    Response.json({
      usage: { cost: 0.001 },
      choices: [{ finish_reason: "stop", message: { content: "{" } }],
    }),
  ];
  mockProvider(t, async () => responses.shift()!);
  while (responses.length)
    await assert.rejects(analyzeMeal(await photo), {
      code: "invalid_response",
      costUsd: 0.001,
    });
});

test("omite detalles del proveedor y no reintenta", async (t) => {
  const request = mockProvider(
    t,
    async () => new Response("detalle privado", { status: 429 }),
  );
  await assert.rejects(
    analyzeMeal(await photo),
    (e) => e instanceof VisionError && e.message === "provider",
  );
  assert.equal(request.mock.callCount(), 1);
});

test("cancela la solicitud al vencer el plazo", async (t) => {
  const controller = new AbortController();
  const timer = t.mock.method(AbortSignal, "timeout", () => controller.signal);
  mockProvider(t, async (_, init) => {
    controller.abort();
    init?.signal?.throwIfAborted();
    return reply(draft);
  });
  await assert.rejects(analyzeMeal(await photo), { code: "timeout" });
  assert.equal(timer.mock.calls[0].arguments[0], 15000);
});
test("una descripción solo envía el texto y una etiqueta no inventa ajustes", async (t) => {
  const mock = mockProvider(t, async () => reply(draft));
  const result = await analyzeMeal("una marraqueta con palta");
  assert.equal(result.meal?.name, meal.name);
  const payload = JSON.parse(String(mock.mock.calls[0].arguments[1]?.body));
  assert.equal(payload.messages[1].content, "una marraqueta con palta");
  assert.match(payload.messages[0].content, /descripción/);
  await assert.rejects(analyzeMeal(await photo, true), {
    code: "invalid_response",
  });
  assert.match(
    String(mock.mock.calls[1].arguments[1]?.body),
    /tabla nutricional/,
  );
});
