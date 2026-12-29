"use client";
import { useEffect, useState } from "react";
import { request } from "./account";
import { weightTrend, type WeighIn as Point } from "@/domain/weight-trend";
const kg = (v: number) =>
  v.toLocaleString("es-CL", { maximumFractionDigits: 2 }) + " kg";
export function Weights({
  today,
  demo,
  target,
}: {
  today: string;
  demo: boolean;
  target?: number;
}) {
  const [rows, setRows] = useState<Point[]>([]);
  const [preview, inspect] = useState<Point[]>([]);
  const [busy, setBusy] = useState(!demo);
  const [message, notify] = useState("");
  const [limit, show] = useState(10);
  const refresh = async () => setRows(await request<Point[]>("/api/weights"));
  useEffect(() => {
    if (!demo)
      refresh()
        .catch(() => notify("No pudimos leer el historial."))
        .finally(() => setBusy(false));
  }, [demo]);
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const { daily, current, previous, change } = weightTrend(rows, today);
  const last = daily.at(-1);
  const recent = daily.slice(-30);
  const min = Math.min(...recent.map((x) => x.kg)),
    max = Math.max(...recent.map((x) => x.kg));
  const coords = recent.map((r) => [
    10 +
      (280 * (recent[0].daysAgo - r.daysAgo)) /
        Math.max(recent[0].daysAgo - recent[recent.length - 1].daysAgo, 1),
    85 - (70 * (r.kg - min)) / Math.max(1, max - min),
  ]);
  async function execute(job: () => Promise<void>) {
    setBusy(true);
    notify("");
    try {
      await job();
    } catch {
      notify(
        "No se completó la operación. Revisa los datos y vuelve a intentar. Al reimportar se omiten duplicados.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid">
      <section className="panel">
        <h2>{last ? kg(last.kg) : "Mi peso"}</h2>
        {last && (
          <small>
            {last.count > 1 ? "Promedio del día" : "Último registro"} ·{" "}
            {last.date}
          </small>
        )}
        {target && <p>Objetivo · {target} kg</p>}
        {recent.length > 1 && (
          <>
            <svg
              viewBox="0 0 300 100"
              role="img"
              aria-label="Evolución del promedio diario de peso"
            >
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                points={coords.map((p) => p.join(",")).join(" ")}
              />
              {coords.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="3" fill="var(--accent)" />
              ))}
            </svg>
            <p>
              {recent[0].date} a {last?.date} · {kg(min)} a {kg(max)}
            </p>
          </>
        )}
        {last && (
          <section className="weekly">
            <h3>Últimos 7 días</h3>
            <div className="title">
              <b>
                {current.average === null ? "Sin pesajes" : kg(current.average)}
              </b>
              <small>{current.days} de 7 días</small>
            </div>
            {change !== null && previous.average !== null ? (
              <p>
                Semana anterior · {kg(previous.average)} ({previous.days} de 7
                días). Cambio de {change > 0 ? "+" : ""}
                {kg(change)}.
              </p>
            ) : (
              <p>Para comparar, registra tu peso en ambas semanas.</p>
            )}
            <small>
              Promediamos los pesajes de cada día y omitimos los días sin datos.
            </small>
          </section>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const point = {
              date: String(data.get("date")),
              kg: Number(data.get("kg")),
            };
            void execute(async () => {
              if (!demo) await request("/api/weights", point);
              setRows([...rows, point]);
              notify("Peso registrado.");
            });
          }}
        >
          <div className="pair">
            <label>
              Fecha
              <input
                type="date"
                name="date"
                defaultValue={today}
                max={today}
                required
              />
            </label>
            <label>
              Peso (kg)
              <input
                type="number"
                name="kg"
                min=".1"
                max="1000"
                step=".01"
                inputMode="decimal"
                required
              />
            </label>
          </div>
          <button className="primary" disabled={busy}>
            Registrar peso
          </button>
        </form>
        <h3>Importar historial</h3>
        <p>
          El ZIP o XML de Apple Salud y los CSV se leen aquí. Solo se guardan
          fechas y pesos tras confirmar.
        </p>
        <label>
          Archivo de peso
          <input
            type="file"
            disabled={busy}
            accept=".xml,.csv,.zip"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              inspect([]);
              if (file)
                void execute(async () => {
                  const { parseWeights } = await import("@/domain/imports");
                  const points = await parseWeights(file);
                  inspect(points);
                  if (!points.length) notify("No se encontraron pesos.");
                });
            }}
          />
        </label>
        {preview.length > 0 && (
          <>
            <b>{preview.length} registros encontrados</b>
            {preview.slice(0, 3).map((p, i) => (
              <p key={i}>
                {p.date} · {p.kg} kg
              </p>
            ))}
            <button disabled={busy} onClick={() => inspect([])}>
              Cancelar
            </button>
            <button
              disabled={busy}
              className="primary"
              onClick={() =>
                execute(async () => {
                  let inserted = 0;
                  if (demo) {
                    const known = new Set(rows.map((p) => p.date + "/" + p.kg));
                    const fresh = preview.filter((p) => {
                      const k = p.date + "/" + p.kg;
                      if (known.has(k)) return false;
                      known.add(k);
                      return true;
                    });
                    setRows([...rows, ...fresh]);
                    inserted = fresh.length;
                  } else {
                    for (let i = 0; i < preview.length; i += 500) {
                      const result = await request<{ inserted: number }>(
                        "/api/weights/import",
                        { weights: preview.slice(i, i + 500) },
                      );
                      inserted += result.inserted;
                    }
                    await refresh();
                  }
                  notify(
                    inserted +
                      " nuevos · " +
                      (preview.length - inserted) +
                      " omitidos",
                  );
                  inspect([]);
                })
              }
            >
              Confirmar importación
            </button>
          </>
        )}
        <p role="status">{busy ? "Procesando…" : message}</p>
      </section>
      <section className="panel">
        <h2>Historial</h2>
        {!busy && !rows.length && (
          <p>Registra tu primer peso o importa tus mediciones.</p>
        )}
        {sorted
          .reverse()
          .slice(0, limit)
          .map((r, i) => (
            <article key={i}>
              <span>{r.date}</span>
              <b>{kg(r.kg)}</b>
            </article>
          ))}
        {limit < rows.length && (
          <button onClick={() => show(limit + 20)}>Ver más</button>
        )}
      </section>
    </div>
  );
}
