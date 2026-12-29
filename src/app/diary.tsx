"use client";
import { Energy } from "./energy";
import { Scan } from "./scan";
import type { Estimate } from "@/domain/estimate";
import { request } from "./account";
import { useEffect, useState, useRef } from "react";
import {
  Flame,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sunrise,
  Sun,
  Apple,
  Utensils,
  Trash2,
  X,
} from "lucide-react";
import { summary, type Meal } from "@/domain/diary";

function shift(day: string, delta: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}
function label(day: string, options: Intl.DateTimeFormatOptions) {
  return new Date(day + "T12:00:00Z").toLocaleDateString("es-CL", {
    ...options,
    timeZone: "UTC",
  });
}
const number = (n: number) =>
  n.toLocaleString("es-CL", { maximumFractionDigits: 1 });
const macros = [
  ["protein", "Proteínas", 130, "#c9fa65"],
  ["carbs", "Carbohidratos", 240, "#ad9aff"],
  ["fat", "Grasas", 70, "#ffae79"],
] as const;
export default function Diary({
  today,
  demo = false,
}: {
  today: string;
  demo?: boolean;
}) {
  const [day, select] = useState(today);
  const [meals, update] = useState<Meal[]>(
    demo
      ? [
          {
            id: "a",
            date: today,
            time: "08:15",
            name: "Tostadas con palta y huevo",
            kcal: 420,
            protein: 22,
            carbs: 47,
            fat: 16,
          },
          {
            id: "b",
            date: today,
            time: "13:30",
            name: "Pollo con arroz y ensalada",
            kcal: 685,
            protein: 52,
            carbs: 81,
            fat: 17,
          },
          {
            id: "c",
            date: today,
            time: "16:20",
            name: "Yogur con arándanos",
            kcal: 175,
            protein: 14,
            carbs: 22,
            fat: 3,
          },
        ]
      : [],
  );
  const [busy, setBusy] = useState(!demo);
  const [error, setError] = useState("");
  useEffect(() => {
    if (demo) return;
    let active = true;
    setBusy(true);
    setError("");
    update([]);
    request<Meal[]>("/api/meals?date=" + day)
      .then((rows) => {
        if (active) update(rows);
      })
      .catch(() => {
        if (active) setError("No se pudo cargar el diario.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [day, demo]);
  async function save(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError("No se pudo guardar el cambio. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }
  const [mode, setMode] = useState<"scan" | "manual">("manual");
  const [draft, setDraft] = useState<Estimate>();
  const [version, reset] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const [customGoal, applyGoal] = useState<number>();
  const goalKcal = customGoal ?? 2100;
  const { totals, balance, progress, entries } = summary(meals, day, goalKcal);
  const monday = shift(day, -((new Date(day + "T12:00Z").getUTCDay() + 6) % 7));
  return (
    <main>
      <header>
        <strong>
          <Flame fill="currentColor" />
          LajjoKalories
        </strong>
        {demo ? (
          <small>Demo · Sin guardar</small>
        ) : (
          <button
            disabled={busy}
            onClick={() =>
              save(async () => {
                await request("/api/auth/sign-out", {});
                location.reload();
              })
            }
          >
            Cerrar sesión
          </button>
        )}
      </header>
      <Energy apply={applyGoal} />
      <div className="title">
        <h1>Mi diario</h1>
        <button onClick={() => select(today)}>Hoy</button>
      </div>
      {error && <p role="alert">{error}</p>}
      <section inert={busy} className="calendar" aria-label="Calendario">
        <div className="month">
          <button
            aria-label="Semana anterior"
            onClick={() => select(shift(day, -7))}
          >
            <ChevronLeft />
          </button>
          <b>{label(day, { month: "long", year: "numeric" })}</b>
          <button
            aria-label="Semana siguiente"
            onClick={() => select(shift(day, 7))}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="week">
          {Array.from({ length: 7 }, (_, i) => {
            const d = shift(monday, i);
            return (
              <button
                key={d}
                aria-pressed={d === day}
                aria-label={label(d, { dateStyle: "full" })}
                onClick={() => select(d)}
              >
                {"LMXJVSD"[i]}
                <b>{Number(d.slice(-2))}</b>
              </button>
            );
          })}
        </div>
      </section>
      <div className="grid">
        <section className="panel">
          <div className="ring">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle
                cx="100"
                cy="100"
                r="90"
                stroke="#353934"
                strokeWidth="13"
              />
              {progress > 0 && (
                <circle
                  cx="100"
                  cy="100"
                  r="90"
                  stroke="currentColor"
                  strokeWidth="13"
                  pathLength="100"
                  strokeDasharray={progress * 100 + " 100"}
                  strokeLinecap="round"
                />
              )}
              <circle
                cx="100"
                cy="100"
                r="77"
                stroke="#62675d"
                strokeWidth="3"
                pathLength="120"
                strokeDasharray=".35 1.65"
              />
            </svg>
            <div>
              <Flame size={22} />
              <strong>{number(Math.abs(balance))}</strong>kcal{" "}
              {balance < 0 ? "sobre la meta" : "restantes"}
            </div>
          </div>
          <p>
            <b>{number(totals.kcal)}</b> de {number(goalKcal)} kcal consumidas
            {!customGoal && <small> · Meta de ejemplo</small>}
          </p>
          {macros.map(([key, title, goal, color]) => (
            <div className="macro" key={key}>
              <span>{title}</span>
              <span>
                <b>{number(totals[key])}</b> / {goal} g
              </span>
              <progress
                style={{ accentColor: color }}
                max={goal}
                value={totals[key]}
              />
            </div>
          ))}
        </section>
        <section className="list">
          <div className="title">
            <h2>Comidas</h2>
            <span>{label(day, { day: "numeric", month: "short" })}</span>
          </div>
          {busy && <p role="status">Actualizando…</p>}
          {!busy && !error && entries.length === 0 && (
            <p>Aún no hay comidas para este día.</p>
          )}
          {entries.map((m) => {
            const Icon =
              m.time < "11:00"
                ? Sunrise
                : m.time < "15:00"
                  ? Sun
                  : m.time < "19:00"
                    ? Apple
                    : Utensils;
            return (
              <article key={m.id}>
                <i>
                  <Icon />
                </i>
                <div>
                  <b>{m.name}</b>
                  <span>
                    {m.time} · {number(m.kcal)} kcal
                  </span>
                </div>
                <button
                  disabled={busy}
                  aria-label={"Eliminar " + m.name}
                  onClick={() => {
                    if (confirm("¿Eliminar " + m.name + "?"))
                      void save(async () => {
                        if (!demo)
                          await request(
                            "/api/meals?id=" + m.id,
                            undefined,
                            "DELETE",
                          );
                        update(meals.filter((x) => x.id !== m.id));
                      });
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </article>
            );
          })}
          <button
            className="primary"
            disabled={busy}
            onClick={() => modal.current?.showModal()}
          >
            <Plus /> Registrar comida
          </button>
          {demo && <p>Datos de ejemplo. Los cambios se pierden al recargar.</p>}
        </section>
      </div>
      <dialog
        onClose={() => {
          setDraft(undefined);
          setMode("manual");
          reset((v) => v + 1);
        }}
        ref={modal}
        aria-label="Registrar comida"
      >
        <div className="title">
          <h2>Registrar comida</h2>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="modes">
          <button
            aria-pressed={mode === "manual"}
            onClick={() => setMode("manual")}
          >
            Manual
          </button>
          <button
            aria-pressed={mode === "scan"}
            onClick={() => setMode("scan")}
          >
            Foto con IA
          </button>
        </div>
        {mode === "scan" ? (
          <Scan
            demo={demo}
            accept={(value) => {
              setDraft(value);
              setMode("manual");
            }}
          />
        ) : (
          <form
            key={version}
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                data = new FormData(form);
              const name = String(data.get("name")).trim();
              if (!name) return;
              const input = {
                name,

                date: day,
                time: String(data.get("time")),
                kcal: Number(data.get("kcal")),
                protein: Number(data.get("protein")),
                fat: Number(data.get("fat")),
                carbs: Number(data.get("carbs")),
              };
              void save(async () => {
                const row = demo
                  ? { ...input, id: crypto.randomUUID() }
                  : await request<Meal>("/api/meals", input);
                update([...meals, row]);
                form.reset();
                modal.current?.close();
              });
            }}
          >
            {draft && (
              <p>
                Valores estimados. Corrige la porción y los nutrientes antes de
                guardar.
              </p>
            )}
            <label>
              Comida
              <input
                name="name"
                defaultValue={draft?.name}
                maxLength={200}
                required
                pattern=".*\S.*"
                placeholder="Ej. Avena con fruta"
              />
            </label>
            <label>
              Hora
              <input name="time" type="time" defaultValue="12:00" required />
            </label>
            <label>
              Energía (kcal)
              <input
                name="kcal"
                defaultValue={draft?.kcal}
                type="number"
                inputMode="numeric"
                min="0"
                max="20000"
                required
              />
            </label>
            {macros.map(([key, title]) => (
              <label key={key}>
                {title} (g)
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.1"
                  max="5000"
                  name={key}
                  defaultValue={draft?.[key] ?? 0}
                  required
                />
              </label>
            ))}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="primary">
              Agregar al diario
            </button>
          </form>
        )}
      </dialog>
    </main>
  );
}
