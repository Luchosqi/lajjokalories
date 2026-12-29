"use client";
import { useState, useEffect } from "react";
import { request } from "./account";
import type { Meal } from "@/domain/diary";
export type Favorite = Omit<Meal, "date" | "time">;
type Profile = Omit<Favorite, "id"> & { heightCm: number; targetKg: number };
type Tracking = {
  profile: Profile | null;
  waterMl: number;
  favorites: Favorite[];
};
type Command =
  | { kind: "profile"; profile: Profile }
  | { kind: "favorite"; meal: Omit<Favorite, "id"> }
  | { kind: "remove"; id: string }
  | { kind: "water"; date: string; waterMl: number };
const empty: Tracking = { profile: null, waterMl: 0, favorites: [] };
export function useTracking(day: string, demo: boolean) {
  const [data, set] = useState(empty);
  const [days, setDays] = useState<Record<string, number>>({});
  const [pending, wait] = useState(!demo);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (demo) return;
    let active = true;
    wait(true);
    fail(false);
    request<Tracking>("/api/tracking?date=" + day)
      .then((d) => {
        if (active) set(d);
      })
      .catch(() => {
        if (active) {
          fail(true);
          set(empty);
        }
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [day, demo]);
  async function commit(command: Command) {
    if (!demo) {
      await request("/api/tracking", command);
      set(await request<Tracking>("/api/tracking?date=" + day));
      return;
    }
    switch (command.kind) {
      case "water":
        setDays({ ...days, [day]: command.waterMl });
        break;
      case "profile":
        set({ ...data, profile: command.profile });
        break;
      case "favorite":
        set({
          ...data,
          favorites: [
            ...data.favorites,
            { ...command.meal, id: crypto.randomUUID() },
          ],
        });
        break;
      case "remove":
        set({
          ...data,
          favorites: data.favorites.filter((m) => m.id !== command.id),
        });
    }
  }
  return {
    ...data,
    waterMl: demo ? (days[day] ?? 0) : data.waterMl,
    commit,
    pending,
    failed,
  };
}
const fields = [
  ["heightCm", "Estatura (cm)"],
  ["targetKg", "Peso objetivo (kg)"],
  ["kcal", "Energía (kcal)"],
  ["protein", "Proteínas (g)"],
  ["carbs", "Carbohidratos (g)"],
  ["fat", "Grasas (g)"],
] as const;
export function ProfileForm({
  profile,
  kcal,
  submit,
  busy,
}: {
  profile: Profile | null;
  kcal?: number;
  submit: (p: Profile) => void;
  busy: boolean;
}) {
  return (
    <section className="panel">
      <h2>Mis objetivos</h2>
      <p>
        Ingresa las metas que quieres seguir. La calculadora de mantenimiento
        puede completar la energía diaria.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          submit({
            name: String(data.get("name")).trim(),
            heightCm: Number(data.get("heightCm")),
            targetKg: Number(data.get("targetKg")),
            kcal: Number(data.get("kcal")),
            protein: Number(data.get("protein")),
            carbs: Number(data.get("carbs")),
            fat: Number(data.get("fat")),
          });
        }}
      >
        <label>
          Nombre
          <input
            name="name"
            autoComplete="given-name"
            defaultValue={profile?.name}
            required
            maxLength={100}
          />
        </label>
        <div className="pair">
          {fields.map(([key, title]) => (
            <label key={key}>
              {title}
              <input
                key={key === "kcal" ? kcal : key}
                name={key}
                required
                min={
                  key === "kcal" || key === "heightCm" || key === "targetKg"
                    ? 1
                    : 0
                }
                max={key === "kcal" ? 20000 : 5000}
                type="number"
                inputMode="decimal"
                step="0.1"
                defaultValue={
                  key === "kcal" ? (kcal ?? profile?.kcal) : profile?.[key]
                }
              />
            </label>
          ))}
        </div>
        <button className="primary" disabled={busy}>
          Guardar objetivos
        </button>
      </form>
    </section>
  );
}
type Usage = {
  spentUsd: number;
  reservedUsd: number;
  budgetUsd: number;
  requests: number;
};
export function UsagePanel({ admin }: { admin: boolean }) {
  const [quota, setQuota] = useState<{ used: number; limit: number }>();
  const [usage, setUsage] = useState<Usage>();
  useEffect(() => {
    request<{ used: number; limit: number }>("/api/vision")
      .then(setQuota)
      .catch(() => {});
    if (admin)
      request<Usage>("/api/admin/usage")
        .then(setUsage)
        .catch(() => {});
  }, [admin]);
  return (
    <section className="panel">
      <h2>Análisis de fotos</h2>
      <p>
        {quota
          ? quota.used + " de " + quota.limit + " análisis hoy"
          : "Consumo no disponible"}
      </p>
      {admin &&
        (usage ? (
          <>
            <p>
              {usage.requests} solicitudes · Presupuesto de USD{" "}
              {usage.budgetUsd}
            </p>
            <p>
              Usado USD {usage.spentUsd} · Reservado USD {usage.reservedUsd}
            </p>
          </>
        ) : (
          <p>No hay datos de administración disponibles.</p>
        ))}
    </section>
  );
}
