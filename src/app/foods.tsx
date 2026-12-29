"use client";
import { useEffect, useState } from "react";
import { productPortion, type Product } from "@/domain/product";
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
  accept,
  favorites,
}: {
  accept: (v: Estimate) => void;
  favorites: Favorite[];
}) {
  const [product, found] = useState<Product>();
  const [code, setCode] = useState("");
  const [recipes, load] = useState<Recipe[]>([]);
  const [grams, change] = useState("100");
  const [busy, wait] = useState(false);
  const [error, notify] = useState("");
  useEffect(() => {
    request<Recipe[]>("/api/recipes")
      .then(load)
      .catch(() => notify("No se pudieron cargar las recetas."));
  }, []);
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
  const portion =
    product && Number(grams) > 0 && Number(grams) <= 5000
      ? adjust(
          { ...productPortion(product, Number(grams)), portion: grams + " g" },
          [],
        )
      : null;
  return (
    <section className="foods">
      <h3>Buscar por código de barras</h3>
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
          void run(
            async () =>
              found(
                await request<Product>(
                  "/api/products?barcode=" + encodeURIComponent(code),
                ),
              ),
            "Producto no disponible. Revisa el código o usa el registro manual.",
          );
        }}
      >
        <label>
          Código del envase
          <input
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
          Consultar en Open Food Facts
        </button>
      </form>
      {product && (
        <>
          <h3>{product.name}</h3>
          <label>
            ¿Cuántos gramos comiste?
            <input
              type="number"
              step="any"
              min="0"
              max="5000"
              value={grams}
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <p>Para líquidos, revisa si la etiqueta usa 100 ml.</p>
          <a
            href={"https://world.openfoodfacts.org/product/" + product.barcode}
          >
            Open Food Facts
          </a>{" "}
          ·{" "}
          <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>
          {portion && (
            <button className="primary" onClick={() => accept(portion)}>
              Revisar · {portion.kcal} kcal
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <h3>Mis recetas</h3>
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
