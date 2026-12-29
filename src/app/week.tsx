"use client";
import { useEffect, useState } from "react";
import { request } from "./account";
import { average, type Day, type Metric } from "@/domain/week";
const fields = [
  ["kcal", "Comida", "kcal"],
  ["steps", "Pasos", ""],
  ["sleepMinutes", "Sueño", ""],
  ["activeKcal", "Actividad", "kcal"],
  ["waterMl", "Agua", "ml"],
  ["protein", "Proteínas", "g"],
] as const;
function format(n: number | null, key: Metric, unit: string) {
  if (n === null) return "—";
  if (key === "sleepMinutes")
    return (
      Math.floor(Math.round(n) / 60) + " h " + (Math.round(n) % 60) + " min"
    );
  return Math.round(n).toLocaleString("es-CL") + " " + unit;
}
export function Week({ today, local }: { today: string; local?: Day[] }) {
  const [remote, set] = useState<Day[]>([]);
  const days = local ?? remote;
  const [error, fail] = useState(false);
  const [metric, select] = useState<Metric>("kcal");
  useEffect(() => {
    if (local) return;
    let alive = true;
    request<{ days: Day[] }>("/api/reports?end=" + today)
      .then((r) => {
        if (alive) set(r.days);
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [today, local]);
  if (error) return <p role="alert">No se pudo cargar el resumen semanal.</p>;
  if (!days.length) return <p role="status">Calculando tu semana…</p>;
  const current = days.slice(7),
    previous = days.slice(0, 7);
  const max = Math.max(1, ...days.map((d) => d[metric] ?? 0));
  const unit = fields.find((f) => f[0] === metric)![2];
  const coverage = average(current, metric).count;
  return (
    <section className="panel report">
      <h2>Tu semana</h2>
      <p>
        Promedios diarios de los últimos 7 días, incluido hoy. Elige una fila
        para ver el detalle.
      </p>
      <div className="compare">
        <small>Promedio</small>
        <small>Anterior</small>
        <small>Actual</small>
      </div>
      {fields.map(([key, label, unit]) => (
        <button
          key={key}
          className="compare"
          aria-pressed={metric === key}
          onClick={() => select(key)}
        >
          <span>{label}</span>
          <span>{format(average(previous, key).mean, key, unit)}</span>
          <b>{format(average(current, key).mean, key, unit)}</b>
        </button>
      ))}
      <div className="columns">
        {current.map((d) => (
          <div key={d.date}>
            <small>
              {metric === "sleepMinutes" && d.sleepMinutes !== null
                ? Math.floor(d.sleepMinutes / 60) +
                  ":" +
                  String(d.sleepMinutes % 60).padStart(2, "0")
                : format(d[metric], metric, "")}
            </small>
            <div
              style={{
                height: Math.max(2, (70 * (d[metric] ?? 0)) / max),
                background:
                  d[metric] === null ? "var(--line)" : "var(--accent)",
              }}
            />
            <small>
              {d.date.slice(8)}/{d.date.slice(5, 7)}
            </small>
          </div>
        ))}
      </div>
      <p>
        {coverage} de 7 días con datos {unit && "(" + unit + ")"}. Los días sin
        registro se omiten. Un día incompleto puede bajar el promedio.
      </p>
    </section>
  );
}
