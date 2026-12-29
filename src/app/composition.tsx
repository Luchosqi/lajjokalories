"use client";
import { useState, useEffect } from "react";
import { request } from "./account";
import { Trash2 } from "lucide-react";
const fields = [
  ["waistCm", "Cintura", "cm", 500],
  ["bodyFatPct", "Grasa corporal", "%", 99.99],
  ["muscleKg", "Músculo", "kg", 500],
  ["visceralFat", "Grasa visceral", "nivel", 100],
] as const;
type Row = { id: string; date: string; source: string } & Record<
  (typeof fields)[number][0],
  number | null
>;
export function Composition({ demo, today }: { demo: boolean; today: string }) {
  const [rows, set] = useState<Row[]>([]);
  const [message, notify] = useState("");
  const [busy, wait] = useState(!demo);
  const [source, filter] = useState("");
  useEffect(() => {
    if (!demo)
      request<Row[]>("/api/composition")
        .then(set)
        .catch(() => notify("No se pudo leer el historial."))
        .finally(() => wait(false));
  }, [demo]);
  const visible = rows.filter((r) => !source || r.source === source);
  const waist = visible.filter((r) => r.waistCm !== null);
  const last = waist[0],
    prior =
      last && waist.find((r) => r.source === last.source && r.date < last.date);
  async function run(action: () => Promise<void>) {
    wait(true);
    notify("");
    try {
      await action();
    } catch {
      notify("No se pudo guardar el cambio. Revisa los datos.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel body-log">
      <h2>Cintura y composición corporal</h2>
      <p>
        Puedes empezar solo con tu cintura. Para comparar resultados, usa el
        mismo método y elige un nombre para cada báscula o gimnasio.
      </p>
      {last && (
        <div className="weekly">
          <small>
            Cintura · {last.source} · {last.date}
          </small>
          <h2>{last.waistCm} cm</h2>
          {prior && (
            <span>
              Antes · {prior.waistCm} cm el {prior.date}
            </span>
          )}
        </div>
      )}
      <details open={!rows.length}>
        <summary>Agregar medición</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              data = new FormData(form);
            const values = Object.fromEntries(
              fields.map(([key]) => [
                key,
                data.get(key) === "" ? null : Number(data.get(key)),
              ]),
            ) as Pick<Row, (typeof fields)[number][0]>;
            if (!Object.values(values).some((v) => v !== null)) {
              notify("Ingresa al menos una medición.");
              return;
            }
            const input = {
              date: String(data.get("date")),
              source: String(data.get("source")).trim(),
              ...values,
            };
            if (!input.source) {
              notify("Indica dónde te mediste.");
              return;
            }
            void run(async () => {
              const row = demo
                ? { id: crypto.randomUUID(), ...input }
                : await request<Row>("/api/composition", input);
              set([row, ...rows].sort((a, b) => b.date.localeCompare(a.date)));
              filter("");
              form.reset();
              notify("Medición guardada.");
            });
          }}
        >
          <label>
            Fecha
            <input
              name="date"
              type="date"
              defaultValue={today}
              max={today}
              required
            />
          </label>
          <label>
            ¿Dónde te mediste?
            <input
              name="source"
              list="sources"
              defaultValue={rows[0]?.source ?? "Casa"}
              maxLength={100}
              required
            />
          </label>
          <datalist id="sources">
            {Array.from(new Set(rows.map((r) => r.source))).map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <div className="pair">
            {fields.map(([key, title, unit, max]) => (
              <label key={key}>
                {title} ({unit})
                <input
                  name={key}
                  type="number"
                  inputMode="decimal"
                  min={key === "visceralFat" ? 0 : 0.01}
                  step=".01"
                  max={max}
                />
              </label>
            ))}
          </div>
          <button disabled={busy} className="primary">
            Guardar medición
          </button>
        </form>
      </details>
      <p role="status">{message}</p>
      {rows.length > 0 && (
        <label>
          Mostrar mediciones de
          <select value={source} onChange={(e) => filter(e.target.value)}>
            <option value="">Todos</option>
            {Array.from(new Set(rows.map((r) => r.source))).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      )}
      {visible.map((row) => (
        <article key={row.id}>
          <div>
            <b>
              {row.source} · {row.date}
            </b>
            {fields.map(
              ([key, title, unit]) =>
                row[key] !== null && (
                  <span key={key}>
                    {title} · {row[key]} {unit}
                  </span>
                ),
            )}
          </div>
          <button
            aria-label={"Eliminar medición del " + row.date}
            disabled={busy}
            onClick={() => {
              if (confirm("¿Eliminar esta medición?"))
                void run(async () => {
                  if (!demo)
                    await request(
                      "/api/composition?id=" + row.id,
                      undefined,
                      "DELETE",
                    );
                  set(rows.filter((x) => x.id !== row.id));
                  filter("");
                });
            }}
          >
            <Trash2 size={17} />
          </button>
        </article>
      ))}
    </section>
  );
}
