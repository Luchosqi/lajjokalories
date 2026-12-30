"use client";
import { Reminders } from "./reminders";
import { Foods } from "./foods";
import { appPath } from "@/paths";
import { Pencil } from "lucide-react";
import { useTracking, UsagePanel } from "./tracking";
import { Composition } from "./composition";
import { Week } from "./week";
import { Weights } from "./weights";
import {
  Star,
  Droplets,
  UserRound,
  ChartSpline,
  NotebookText,
} from "lucide-react";
import { useWellness, DailyPanel, Connection } from "./wellness";
import { Guide } from "./energy";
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
  admin = false,
}: {
  today: string;
  demo?: boolean;
  admin?: boolean;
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
  const [tab, switchTab] = useState("Diario");
  const tracking = useTracking(day, demo);
  const { profile, favorites, waterMl, commit } = tracking;
  const [saving, setBusy] = useState(!demo);
  const busy = saving || tracking.pending;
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
  const [mode, setMode] = useState<
    "scan" | "manual" | "foods" | "label" | "text"
  >("manual");
  const [mealTime, setMealTime] = useState("12:00");
  const [editing, edit] = useState<Meal>();
  const [draft, setDraft] = useState<Estimate>();
  const [version, reset] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const wellness = useWellness(day, demo);
  const goalKcal = profile?.kcal ?? 2100;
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
                location.replace(appPath("/"));
              })
            }
          >
            Cerrar sesión
          </button>
        )}
      </header>
      <nav>
        {(
          [
            ["Diario", NotebookText],
            ["Progreso", ChartSpline],
            ["Perfil", UserRound],
          ] as const
        ).map(([name, Icon]) => (
          <button
            key={name}
            disabled={busy}
            aria-pressed={tab === name}
            onClick={() => {
              setError("");
              switchTab(name);
            }}
          >
            <Icon size={17} />
            {name}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {tracking.failed && (
        <p role="alert">
          No pudimos cargar tus metas ni favoritos. Vuelve a cargar la página.
        </p>
      )}
      <div hidden={tab !== "Progreso"}>
        {tab === "Progreso" && (
          <Week
            today={today}
            local={
              demo
                ? Array.from({ length: 14 }, (_, i) => {
                    const date = shift(today, i - 13);
                    const list = meals.filter((m) => m.date === date);
                    const daily = wellness.byDay[date];
                    return {
                      date,
                      meals: list.length,
                      kcal: list.length
                        ? list.reduce((v, m) => v + m.kcal, 0)
                        : null,
                      protein: list.length
                        ? list.reduce((v, m) => v + m.protein, 0)
                        : null,
                      waterMl: tracking.waterByDay[date] ?? null,
                      steps: daily?.steps ?? null,
                      sleepMinutes: daily?.sleepMinutes ?? null,
                      activeKcal: daily?.activeKcal ?? null,
                    };
                  })
                : undefined
            }
          />
        )}
        <Composition today={today} demo={demo} />
        <Weights
          today={today}
          demo={demo}
          target={profile?.targetKg ?? undefined}
        />
      </div>
      {tab === "Perfil" && (
        <>
          <div className="grid">
            <Guide
              profile={profile}
              settings={wellness.settings}
              busy={
                busy || tracking.failed || wellness.pending || wellness.error
              }
              submit={(p, settings) =>
                save(async () => {
                  await commit({ kind: "profile", profile: p, settings });
                  wellness.remember(settings);
                  switchTab("Diario");
                })
              }
            />
            <div className="stack">
              <Reminders today={today} />
              {!demo && (
                <>
                  <UsagePanel admin={admin} />
                  <a className="panel" href={appPath("/api/export")} download>
                    Descargar mis datos del diario
                  </a>
                  {admin && (
                    <a className="panel" href={appPath("/admin")}>
                      Administrar invitaciones
                    </a>
                  )}
                  <Connection state={wellness} />
                </>
              )}
            </div>
          </div>
        </>
      )}
      <div hidden={tab !== "Diario"}>
        <div className="title">
          <h1>Mi diario</h1>
          <button disabled={busy} onClick={() => select(today)}>
            Hoy
          </button>
        </div>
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
            {!profile && !demo ? (
              <div className="first-plan">
                <h2>Empieza con tu objetivo</h2>
                <p>
                  Cuéntanos cómo es tu semana. Calcularemos tu plan sin que
                  tengas que saber de nutrición.
                </p>
                <p>{number(totals.kcal)} kcal registradas este día</p>
              </div>
            ) : (
              <>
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
                  <b>{number(totals.kcal)}</b> de {number(goalKcal)} kcal
                  consumidas
                  {!profile && <small> · Meta de ejemplo</small>}
                </p>
              </>
            )}
            {!profile && (
              <button className="setup" onClick={() => switchTab("Perfil")}>
                Calcular mi plan
              </button>
            )}
            {(profile || demo) && (
              <details className="macros">
                <summary>Ver proteínas, carbohidratos y grasas</summary>
                {macros.map(([key, title, goal, color]) => (
                  <div className="macro" key={key}>
                    <span>{title}</span>
                    <span>
                      <b>{number(totals[key])}</b> / {profile?.[key] ?? goal} g
                    </span>
                    <progress
                      style={{ accentColor: color }}
                      max={profile?.[key] || goal}
                      value={totals[key]}
                    />
                  </div>
                ))}
              </details>
            )}
            <DailyPanel state={wellness} goal={profile?.kcal} key={day} />
            <div className="water">
              <Droplets size={19} />
              <b>{waterMl} ml</b>
              {[-250, 250].map((delta) => (
                <button
                  key={delta}
                  disabled={busy || tracking.failed || waterMl + delta < 0}
                  onClick={() =>
                    save(() =>
                      commit({
                        kind: "water",
                        date: day,
                        waterMl: waterMl + delta,
                      }),
                    )
                  }
                >
                  {delta > 0 ? "+" : ""}
                  {delta}
                </button>
              ))}
            </div>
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
                    <button
                      className="edit"
                      disabled={busy}
                      aria-label={"Editar " + m.name}
                      onClick={() => {
                        edit(m);
                        setDraft({ ...m, portion: "" });
                        reset((v) => v + 1);
                        modal.current?.showModal();
                      }}
                    >
                      <b>{m.name}</b>
                      <Pencil size={13} />
                    </button>
                    <span>
                      {m.time} · {number(m.kcal)} kcal
                    </span>
                  </div>
                  <button
                    aria-label={"Guardar favorito " + m.name}
                    disabled={
                      busy ||
                      tracking.failed ||
                      favorites.some(
                        (f) => f.name === m.name && f.kcal === m.kcal,
                      )
                    }
                    onClick={() =>
                      save(() =>
                        commit({
                          kind: "favorite",
                          meal: {
                            name: m.name,
                            kcal: m.kcal,
                            protein: m.protein,
                            carbs: m.carbs,
                            fat: m.fat,
                          },
                        }),
                      )
                    }
                  >
                    <Star
                      size={17}
                      fill={
                        favorites.some(
                          (f) => f.name === m.name && f.kcal === m.kcal,
                        )
                          ? "var(--accent)"
                          : "none"
                      }
                    />
                  </button>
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
              onClick={() => {
                setMealTime(new Date().toTimeString().slice(0, 5));
                reset((v) => v + 1);
                setMode(demo ? "manual" : "scan");
                modal.current?.showModal();
              }}
            >
              <Plus /> Registrar comida
            </button>
            {demo && (
              <p>Datos de ejemplo. Los cambios se pierden al recargar.</p>
            )}
          </section>
        </div>
      </div>{" "}
      <dialog
        onClose={() => {
          edit(undefined);
          setDraft(undefined);
          setMode("manual");
          reset((v) => v + 1);
        }}
        ref={modal}
        aria-label="Registrar comida"
      >
        <div className="title">
          <h2>{editing ? "Editar comida" : "Registrar comida"}</h2>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="modes capture-tabs">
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
            Foto del plato
          </button>
          <button
            aria-pressed={mode === "text"}
            onClick={() => setMode("text")}
          >
            Texto o dictado
          </button>
          <button
            aria-pressed={mode === "label"}
            onClick={() => setMode("label")}
          >
            Etiqueta
          </button>
          {!demo && (
            <button
              aria-pressed={mode === "foods"}
              onClick={() => setMode("foods")}
            >
              Productos y recetas
            </button>
          )}
        </div>
        {mode === "manual" && favorites.length > 0 && (
          <details>
            <summary>Mis favoritos ({favorites.length})</summary>
            {favorites.map((f) => (
              <article key={f.id}>
                <button
                  onClick={() => {
                    setDraft({ ...f, portion: "Una porción" });
                    reset((v) => v + 1);
                  }}
                >
                  {f.name} · {f.kcal} kcal
                </button>
                <button
                  disabled={busy}
                  aria-label={"Quitar favorito " + f.name}
                  onClick={() =>
                    save(() => commit({ kind: "remove", id: f.id }))
                  }
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))}
          </details>
        )}
        {mode === "foods" ? (
          <Foods
            favorites={favorites}
            accept={(v) => {
              setDraft(v);
              setMode("manual");
            }}
          />
        ) : mode !== "manual" ? (
          <Scan
            key={mode}
            kind={mode}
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
                  ? { ...input, id: editing?.id ?? crypto.randomUUID() }
                  : editing
                    ? await request<Meal>(
                        "/api/meals?id=" + editing.id,
                        input,
                        "PATCH",
                      )
                    : await request<Meal>("/api/meals", input);
                update(
                  editing
                    ? meals.map((m) => (m.id === row.id ? row : m))
                    : [...meals, row],
                );
                form.reset();
                modal.current?.close();
              });
            }}
          >
            {draft?.portion && (
              <p>{draft.portion} · Revisa la estimación antes de guardar.</p>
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
              <input
                name="time"
                type="time"
                defaultValue={editing?.time ?? mealTime}
                required
              />
            </label>
            <label>
              Energía (kcal)
              <input
                name="kcal"
                defaultValue={draft?.kcal}
                step="any"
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
              {editing ? "Guardar cambios" : "Agregar al diario"}
            </button>
          </form>
        )}
      </dialog>
    </main>
  );
}
