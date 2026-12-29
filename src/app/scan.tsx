"use client";
import { appPath } from "@/paths";
import { Camera, ImagePlus } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { adjust, type Estimate, type Choice } from "@/domain/estimate";
type Draft = {
  meal: Estimate | null;
  questions: { question: string; options: Choice[] }[];
};
const example: Draft = {
  meal: {
    name: "Tostada con palta",
    portion: "Una tostada con media palta",
    kcal: 260,
    protein: 6,
    carbs: 32,
    fat: 12,
  },
  questions: [
    {
      question: "¿Cuánta palta usaste?",
      options: [
        { label: "Un cuarto", kcal: -55, protein: -1, carbs: -2, fat: -5 },
        { label: "Media", kcal: 0, protein: 0, carbs: 0, fat: 0 },
        { label: "Una entera", kcal: 110, protein: 2, carbs: 4, fat: 10 },
      ],
    },
  ],
};
async function compress(file: File) {
  if (file.size > 20 * 1024 ** 2)
    throw new Error("Elige una foto de hasta 20 MB.");
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode().catch(() => {
      throw new Error("No pudimos abrir la foto. Prueba con un JPEG o PNG.");
    });
    const ratio = Math.min(
      1,
      1280 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No pudimos procesar la foto.");
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(new Error("No pudimos preparar la foto.")),
        "image/jpeg",
        0.86,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function Scan({
  demo,
  accept,
}: {
  demo: boolean;
  accept: (estimate: Estimate) => void;
}) {
  const [file, setFile] = useState<Blob>();
  const [photo, preview] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const [answers, choose] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    preview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function select(file: File) {
    setBusy(true);
    setError("");
    setFile(undefined);
    preview("");
    try {
      setFile(await compress(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos abrir la foto.");
    } finally {
      setBusy(false);
    }
  }
  async function analyze() {
    if (!file || busy) return;
    setError("");
    setBusy(true);
    controller.current = new AbortController();
    try {
      const response = await fetch(appPath("/api/vision"), {
        method: "POST",
        headers: { "Content-Type": "image/jpeg", "X-Photo-Consent": "yes" },
        body: file,
        signal: controller.current.signal,
      });
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Límite de análisis alcanzado. Puedes registrar a mano."
            : response.status === 401
              ? "Tu sesión venció. Vuelve a ingresar."
              : "No pudimos analizar la foto. Puedes registrar a mano.",
        );
        return;
      }
      const result: Draft = await response.json();
      if (!result.meal) {
        setError("No identificamos una comida. Prueba otra foto.");
        return;
      }
      setDraft(result);
    } catch {
      setError("No se pudo conectar con el servicio de análisis.");
    } finally {
      setBusy(false);
    }
  }
  const meal =
    draft?.meal &&
    adjust(
      draft.meal,
      draft.questions.map((q, i) => q.options[answers[i]]),
    );
  return (
    <section className="scan">
      {photo && <img src={photo} alt="Vista previa del plato" />}
      {draft?.meal ? (
        <>
          <h3>{draft.meal.name}</h3>
          <small>Estimación inicial · {draft.meal.portion}</small>
          {draft.questions.map((q, i) => (
            <fieldset key={i}>
              <legend>{q.question}</legend>
              {q.options.map((o, j) => (
                <button
                  type="button"
                  key={j}
                  aria-pressed={answers[i] === j}
                  onClick={() => choose({ ...answers, [i]: j })}
                >
                  {o.label}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={answers[i] === undefined}
                onClick={() => {
                  const next = { ...answers };
                  delete next[i];
                  choose(next);
                }}
              >
                No sé
              </button>
            </fieldset>
          ))}
          {meal ? (
            <button
              type="button"
              className="primary"
              onClick={() => accept(meal)}
            >
              Revisar estimación · {meal.kcal} kcal
            </button>
          ) : (
            <p role="alert">Ajustes incompatibles. Revisa las respuestas.</p>
          )}
        </>
      ) : demo ? (
        <button type="button" onClick={() => setDraft(example)}>
          <Camera /> Probar con plato de ejemplo
        </button>
      ) : (
        <>
          <div className="pick">
            {[true, false].map((camera) => (
              <label key={String(camera)}>
                {camera ? (
                  <>
                    <Camera /> Cámara
                  </>
                ) : (
                  <>
                    <ImagePlus /> Galería
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  capture={camera ? "environment" : undefined}
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void select(f);
                  }}
                />
              </label>
            ))}
          </div>
          {file && (
            <>
              <p>
                Al analizar, envías esta imagen sin metadatos a OpenRouter y su
                proveedor de IA. Evita incluir personas o documentos. La app no
                guarda la foto.
              </p>
              <button
                className="primary"
                type="button"
                disabled={busy}
                onClick={analyze}
              >
                Enviar y analizar foto
              </button>
            </>
          )}
        </>
      )}
      {busy && <p role="status">Procesando imagen…</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
