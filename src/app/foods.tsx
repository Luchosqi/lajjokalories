"use client";
import { useEffect, useState } from "react";
import { getCatalog, Portion } from "./catalog";
import type { Item } from "@/domain/catalog";
import { type Product } from "@/domain/product";
import { adjust, type Estimate, type Nutrition } from "@/domain/estimate";
import { request } from "./account";
import type { Favorite } from "./tracking";
type Food = Nutrition & { name: string };
type Recipe = {
  id: string;
  name: string;
  servings: number;
  ingredients: Food[];
  perServing: Nutrition;
};
export function Foods({
  view,
  demo,
  save,
  initialTime,
  saving,
  saveError,
  accept,
  favorites,
}: {
  view: "foods" | "recipes";
  demo: boolean;
  save: (v: Estimate, hour: string) => void;
  initialTime: string;
  saving: boolean;
  saveError: string;
  accept: (v: Estimate) => void;
  favorites: Favorite[];
}) {
  const [product, found] = useState<Item>();
  const [code, setCode] = useState("");
  const [recipes, load] = useState<Recipe[]>([]);
  const [time, when] = useState(initialTime);
  const [busy, wait] = useState(false);
  const [error, notify] = useState("");
  useEffect(() => {
    if (view !== "recipes") return;
    request<Recipe[]>("/api/recipes")
      .then(load)
      .catch(() => notify("No se pudieron cargar las recetas."));
  }, [view]);
  async function run(job: () => Promise<void>, message: string) {
    wait(true);
    notify("");
    try {
      await job();
    } catch {
      notify(message);
    } finally {
      wait(false);
    }
  }
  async function lookup(id: string) {
    const rows = await getCatalog().catch(() => []);
    const local = rows.find((r) => r.item.barcode === id);
    if (local) return found(local.item);
    if (demo) throw Error();
    const remote = await request<Product>(
      "/api/products?barcode=" + encodeURIComponent(id),
    );
    found({ ...remote, grams: 100, unit: "g" });
  }
  const unavailable =
    "No encontramos ese producto. Revisa los dígitos o prueba con la foto de la etiqueta.";
  if (product)
    return (
      <Portion
        item={product}
        onBack={() => found(undefined)}
        save={(v) => {
          if (time) save(v, time);
        }}
        validTime={!!time}
        busy={saving}
        error={!time ? "Elige la hora de la comida." : saveError}
        time={
          <label>
            Hora
            <input
              type="time"
              value={time}
              required
              onChange={(e) => when(e.target.value)}
            />
          </label>
        }
      />
    );
  if (view === "foods")
    return (
      <section className="foods">
        <label>
          Fotografiar el código
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              found(undefined);
              setCode("");
              void run(async () => {
                if (file.size > 15 * 1024 ** 2) throw Error();
                const { BrowserMultiFormatOneDReader } =
                  await import("@zxing/browser");
                const url = URL.createObjectURL(file);
                try {
                  const value = (
                    await new BrowserMultiFormatOneDReader().decodeFromImageUrl(
                      url,
                    )
                  ).getText();
                  if (!/^([0-9]{8}|[0-9]{12,14})$/.test(value)) throw Error();
                  setCode(value);
                  try {
                    await lookup(value);
                  } catch {
                    notify(unavailable);
                  }
                } finally {
                  URL.revokeObjectURL(url);
                }
              }, "No se leyó el código. Escribe los dígitos bajo las barras.");
            }}
          />
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            found(undefined);
            void run(() => lookup(code), unavailable);
          }}
        >
          <label>
            Código del envase
            <input
              disabled={busy}
              value={code}
              onChange={(e) => {
                found(undefined);
                setCode(e.target.value);
              }}
              pattern="([0-9]{8}|[0-9]{12,14})"
              required
              inputMode="numeric"
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Buscando…" : "Buscar producto"}
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
        <p>
          {demo
            ? "La demo busca en el catálogo local."
            : "Si el producto falta en el catálogo, consultaremos su código en Open Food Facts."}
        </p>
      </section>
    );
  return (
    <section className="foods">
      {error && <p role="alert">{error}</p>}
      {recipes.map((r) => (
        <article key={r.id}>
          <button
            onClick={() => {
              const estimate = adjust(
                { ...r.perServing, name: r.name, portion: "Una porción" },
                [],
              );
              if (estimate) accept(estimate);
              else notify("Revisa las cantidades de la receta.");
            }}
          >
            {r.name} · {Math.round(r.perServing.kcal)} kcal
          </button>
          <button
            disabled={busy}
            onClick={() => {
              if (confirm("¿Eliminar la receta?"))
                void run(async () => {
                  await request("/api/recipes?id=" + r.id, undefined, "DELETE");
                  load(recipes.filter((x) => x.id !== r.id));
                }, "No se pudo eliminar.");
            }}
          >
            Quitar
          </button>
        </article>
      ))}
      {!favorites.length ? (
        <p>
          Guarda con la estrella los ingredientes que usas para combinarlos
          aquí.
        </p>
      ) : (
        <details>
          <summary>Crear receta con favoritos</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = new FormData(form);
              const ingredients = favorites
                .filter((f) => data.has(f.id))
                .map(({ name, kcal, protein, carbs, fat }) => ({
                  name,
                  kcal,
                  protein,
                  carbs,
                  fat,
                }));
              if (!ingredients.length) {
                notify("Selecciona al menos un ingrediente.");
                return;
              }
              void run(async () => {
                const recipe = await request<Recipe>("/api/recipes", {
                  name: data.get("name"),
                  servings: Number(data.get("servings")),
                  ingredients,
                });
                load([...recipes, recipe]);
                form.reset();
              }, "No se pudo guardar la receta.");
            }}
          >
            <label>
              Nombre de la receta
              <input required name="name" maxLength={200} />
            </label>
            <label>
              ¿Para cuántas porciones alcanza?
              <input
                name="servings"
                type="number"
                required
                min="1"
                defaultValue="1"
              />
            </label>
            {favorites.map((f) => (
              <label className="ingredient" key={f.id}>
                <input type="checkbox" name={f.id} />
                {f.name} · {f.kcal} kcal
              </label>
            ))}
            <button className="primary" disabled={busy}>
              Guardar receta
            </button>
          </form>
        </details>
      )}
    </section>
  );
}
