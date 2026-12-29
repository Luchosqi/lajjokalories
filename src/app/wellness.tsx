"use client";
import { useEffect, useState } from "react";
import { energy, sleepGuide, type Inputs } from "@/domain/energy";
import { request } from "./account";
import { appPath } from "@/paths";
type Daily = {
  activeKcal: number | null;
  steps: number | null;
  sleepMinutes: number | null;
};
type Wellness = { daily: Daily; settings: Inputs | null; connected: boolean };
const empty: Daily = { activeKcal: null, steps: null, sleepMinutes: null };
export function useWellness(day: string, demo: boolean) {
  const [settings, remember] = useState<Inputs | null>(null);
  const [days, store] = useState<Record<string, Daily>>({});
  const [connected, link] = useState(false);
  const [pending, wait] = useState(!demo);
  const [error, fail] = useState(false);
  useEffect(() => {
    if (demo) return;
    let active = true;
    wait(true);
    fail(false);
    request<Wellness>("/api/wellness?date=" + day)
      .then((data) => {
        if (active) {
          remember(data.settings);
          store({ [day]: data.daily });
          link(data.connected);
        }
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [day, demo]);
  async function save(daily: Daily) {
    if (!demo)
      await request("/api/wellness", { kind: "daily", date: day, daily });
    store({ ...days, [day]: daily });
  }
  return {
    settings,
    remember,
    byDay: days,
    daily: days[day] ?? empty,
    connected,
    link,
    pending,
    error,
    save,
  };
}
type State = ReturnType<typeof useWellness>;
export function DailyPanel({ state, goal }: { state: State; goal?: number }) {
  const { daily, settings } = state;
  const estimate = settings && energy(settings);
  const [message, notify] = useState("");
  const [busy, wait] = useState(false);
  if (state.error) return <p role="alert">No se pudo cargar la actividad.</p>;
  if (state.pending) return null;
  return (
    <section className="daily">
      {estimate && (
        <>
          <div className="title">
            <span>Mantenimiento</span>
            <b>{estimate.maintenance} kcal</b>
          </div>
          <div className="title">
            <span>Meta de comida</span>
            <b>{goal} kcal</b>
          </div>
        </>
      )}
      <div className="title">
        <span>Actividad del reloj</span>
        <b>
          {daily.activeKcal === null ? "Sin datos" : daily.activeKcal + " kcal"}
        </b>
      </div>
      <p>Tu actividad habitual ya está incluida en el mantenimiento.</p>
      <div className="title">
        <span>Pasos</span>
        <b>{daily.steps ?? "Sin datos"}</b>
      </div>
      <div className="title">
        <span>Sueño</span>
        <b>
          {daily.sleepMinutes === null
            ? "Sin datos"
            : Math.floor(daily.sleepMinutes / 60) +
              " h " +
              (daily.sleepMinutes % 60) +
              " min"}
        </b>
      </div>
      {settings && <p>Descanso recomendado · {sleepGuide(settings.age)}</p>}
      <details>
        <summary>Registrar actividad o sueño</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            const data = new FormData(e.currentTarget);
            const value = (key: string) =>
              data.get(key) === "" ? null : Number(data.get(key));
            const hours = value("hours"),
              minutes = value("minutes");
            try {
              await state.save({
                steps: value("steps"),
                activeKcal: value("active"),
                sleepMinutes:
                  hours === null && minutes === null
                    ? null
                    : (hours ?? 0) * 60 + (minutes ?? 0),
              });
              notify("Registro actualizado.");
            } catch {
              notify("Revisa los valores e inténtalo nuevamente.");
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Calorías activas
            <input
              name="active"
              type="number"
              min="0"
              max="20000"
              step="any"
              defaultValue={daily.activeKcal ?? ""}
            />
          </label>
          <label>
            Pasos
            <input
              name="steps"
              type="number"
              min="0"
              max="200000"
              defaultValue={daily.steps ?? ""}
            />
          </label>
          <div className="pair">
            <label>
              Horas de sueño
              <input
                type="number"
                name="hours"
                min="0"
                max="24"
                defaultValue={
                  daily.sleepMinutes === null
                    ? ""
                    : Math.floor(daily.sleepMinutes / 60)
                }
              />
            </label>
            <label>
              Minutos
              <input
                type="number"
                name="minutes"
                min="0"
                max="59"
                defaultValue={
                  daily.sleepMinutes === null ? "" : daily.sleepMinutes % 60
                }
              />
            </label>
          </div>
          <button className="primary" disabled={busy}>
            Guardar actividad
          </button>
          <p role="status">{message}</p>
        </form>
      </details>
    </section>
  );
}
export function Connection({ state }: { state: State }) {
  const [token, setToken] = useState("");
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  async function change(kind: "connect" | "revoke") {
    if (
      state.connected &&
      !confirm("El atajo actual dejará de funcionar. ¿Continuar?")
    )
      return;
    wait(true);
    fail(false);
    setToken("");
    try {
      const result = await request<{ token?: string }>("/api/wellness", {
        kind,
      });
      setToken(result.token ?? "");
      state.link(kind === "connect");
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <details className="panel">
      <summary>Apple Salud y Atajos</summary>
      <p>
        Para sincronizar desde el iPhone, configura un atajo con una petición
        POST a {location.origin + appPath("/api/wellness/sync")}. Usa la
        cabecera Authorization con Bearer seguido de un espacio y tu código.
      </p>
      <p>
        Envía JSON con date (AAAA-MM-DD), steps, activeKcal y sleepMinutes.
        Omite los campos sin datos.
      </p>
      <button disabled={busy} onClick={() => change("connect")}>
        {state.connected ? "Reemplazar código" : "Crear código"}
      </button>
      {state.connected && (
        <button disabled={busy} onClick={() => change("revoke")}>
          Revocar
        </button>
      )}
      {token && (
        <label>
          Guarda el código en tu atajo. Solo se muestra una vez.
          <input readOnly value={token} onFocus={(e) => e.target.select()} />
        </label>
      )}
      {error && <p role="alert">No se pudo actualizar la conexión.</p>}
    </details>
  );
}
