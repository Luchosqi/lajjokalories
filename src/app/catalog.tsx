"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Check,
  Search,
  X,
  Package,
  Wheat,
  Apple,
  Egg,
  Milk,
  Beef,
  Leaf,
  Star,
  StarOff,
} from "lucide-react";
import { appPath } from "@/paths";
import {
  staples,
  portions,
  estimatePortion,
  indexCatalog,
  packaged,
  searchCatalog,
  normalize,
  type Row,
  type Item,
} from "@/domain/catalog";
import type { Estimate } from "@/domain/estimate";
import type { Favorite } from "./tracking";
import s from "./catalog.module.css";

const baseIndex = indexCatalog(staples);
let catalog: Promise<typeof baseIndex> | undefined;
export function getCatalog() {
  if (!catalog)
    catalog = fetch(appPath("/catalog/chile.json?v=20261231"))
      .then(async (response) => {
        if (!response.ok) throw Error();
        const rows: Row[] = await response.json();
        return baseIndex.concat(indexCatalog(rows.map(packaged)));
      })
      .catch((err) => {
        catalog = undefined;
        throw err;
      });
  return catalog;
}

function marker(item: Item) {
  if (item.barcode) return Package;
  const text = normalize(item.name);
  if (/huevo/.test(text)) return Egg;
  if (/pollo|atun|salmon|pavo/.test(text)) return Beef;
  if (/yogur|queso|leche/.test(text)) return Milk;
  if (/arroz|pan |tortilla|avena|fideo/.test(text)) return Wheat;
  if (/manzana|platano|naranja|frutilla/.test(text)) return Apple;
  return Leaf;
}

function Source({ item }: { item?: Item }) {
  return (
    <small className={s.source}>
      {item?.fdc ? (
        <a
          href={
            "https://fdc.nal.usda.gov/food-details/" + item.fdc + "/nutrients"
          }
          target="_blank"
          rel="noreferrer"
        >
          USDA FoodData Central
        </a>
      ) : (
        <>
          {!item && "USDA · "}
          <a
            href={
              item?.barcode
                ? "https://world.openfoodfacts.org/product/" + item.barcode
                : "https://world.openfoodfacts.org/"
            }
            target="_blank"
            rel="noreferrer"
          >
            Open Food Facts
          </a>
          {" · "}
          <a
            href="https://opendatacommons.org/licenses/odbl/1-0/"
            target="_blank"
            rel="noreferrer"
          >
            ODbL
          </a>
        </>
      )}
    </small>
  );
}
export function Portion({
  item,
  onBack,
  save,
  time,
  busy = false,
  error,
  validTime = true,
}: {
  item: Item;
  onBack: () => void;
  save?: (value: Estimate) => void;
  time?: ReactNode;
  busy?: boolean;
  error?: string;
  validTime?: boolean;
}) {
  const [quantity, setQuantity] = useState(String(item.grams));
  const amount = Number(quantity.replace(",", "."));
  const value = estimatePortion(item, amount);
  const Icon = marker(item);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = title.current;
    node?.focus({ preventScroll: true });
    const dialog = node?.closest("dialog");
    if (dialog) dialog.scrollTop = 0;
    else
      node?.parentElement?.parentElement?.previousElementSibling?.scrollIntoView(
        { block: "nearest" },
      );
  }, []);
  const labels = portions(item);
  const brand =
    item.brand && !normalize(item.name).includes(normalize(item.brand))
      ? item.brand
      : "";
  return (
    <div className={s.box}>
      <button type="button" onClick={onBack} className={s.back} disabled={busy}>
        <ArrowLeft size={18} />
        Volver a resultados
      </button>
      <div className={s.heading}>
        <i>
          <Icon />
        </i>
        <div>
          <h3 ref={title} tabIndex={-1}>
            {item.name}
          </h3>
          {brand && <small>{brand}</small>}
        </div>
      </div>
      <div className={s.amount}>
        <label>
          Cantidad en {item.unit === "g" ? "gramos" : "mililitros"}
          <input
            type="text"
            inputMode="decimal"
            maxLength={8}
            value={quantity}
            onChange={(e) => {
              if (/^\d*(?:[.,]\d{0,2})?$/.test(e.target.value))
                setQuantity(e.target.value);
            }}
          />
        </label>
        {time}
      </div>
      <div className={s.portions}>
        {[0.5, 1, 2].map((scale, i) => (
          <button
            type="button"
            key={scale}
            onClick={() =>
              setQuantity(String(Number((item.grams * scale).toFixed(2))))
            }
            aria-pressed={amount === Number((item.grams * scale).toFixed(2))}
          >
            {labels && <b>{labels[i]}</b>}
            {(item.grams * scale).toLocaleString("es-CL")} {item.unit}
          </button>
        ))}
      </div>
      {value ? (
        <div className={s.summary} role="status">
          <strong>{value.kcal} kcal</strong>
          <div>
            {[
              ["Proteínas", value.protein],
              ["Carbos", value.carbs],
              ["Grasas", value.fat],
            ].map(([name, n]) => (
              <span key={name}>
                {name}
                <b>{n.toLocaleString("es-CL")} g</b>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p role="alert">
          Revisa la cantidad. Usa un número mayor que cero y de hasta 5.000{" "}
          {item.unit}.
        </p>
      )}
      {save && (
        <button
          disabled={!value || busy || !validTime}
          className="primary"
          type="button"
          onClick={() => {
            if (value)
              save({
                ...value,
                name: [item.name, brand, value.portion]
                  .filter(Boolean)
                  .join(" · "),
              });
          }}
        >
          <Check size={19} />
          {busy ? "Guardando…" : "Agregar al diario"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <small className={s.note}>
        {item.fdc
          ? "La porción es orientativa. Si pesaste tu comida, escribe los gramos."
          : "Compara con el envase. Los datos los aporta la comunidad."}{" "}
        {item.kcal} kcal por 100 {item.unit}.
      </small>
      <Source item={item} />
    </div>
  );
}

export function Catalog({
  actions,
  extras,
  save,
  initialTime,
  busy,
  error,
  favorites = [],
  remove,
  repeat,
  preview = false,
}: {
  actions?: ReactNode;
  extras?: ReactNode;
  save?: (value: Estimate, time: string) => void;
  initialTime?: string;
  busy?: boolean;
  error?: string;
  favorites?: Favorite[];
  remove?: (f: Favorite) => void;
  repeat?: (f: Favorite) => void;
  preview?: boolean;
}) {
  const [query, search] = useState("");
  const [index, setIndex] = useState(baseIndex);
  const [failed, fail] = useState(false);
  const [active, activate] = useState(!preview);
  const [selected, choose] = useState<Item>();
  const [hour, when] = useState(initialTime ?? "");
  const [limit, show] = useState(preview ? 3 : 5);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!active) return;
    let current = true;
    getCatalog()
      .then((data) => {
        if (current) setIndex(data);
      })
      .catch(() => {
        if (current) fail(true);
      });
    return () => {
      current = false;
    };
  }, [active]);
  const key = normalize(query);
  const results = useMemo(
    () => (key ? searchCatalog(index, key, limit + 1) : staples),
    [index, key, limit],
  );
  const saved = favorites.filter(
    (f) => !key || normalize(f.name).includes(key),
  );
  function change(text: string) {
    search(text);
    show(text ? (preview ? 5 : 10) : preview ? 3 : 5);
  }
  if (selected)
    return (
      <Portion
        item={selected}
        onBack={() => {
          choose(undefined);
          requestAnimationFrame(() =>
            input.current?.focus({ preventScroll: true }),
          );
        }}
        save={
          save
            ? (v) => {
                if (hour) save(v, hour);
              }
            : undefined
        }
        time={
          save ? (
            <label>
              Hora
              <input
                type="time"
                value={hour}
                required
                onChange={(e) => when(e.target.value)}
              />
            </label>
          ) : null
        }
        validTime={!save || !!hour}
        busy={busy}
        error={save && !hour ? "Elige la hora de la comida." : error}
      />
    );
  return (
    <div className={s.box}>
      <div className={s.field}>
        <Search size={21} />
        <input
          ref={input}
          type="search"
          maxLength={80}
          placeholder="Alimento, marca o código"
          aria-label="Buscar alimento, marca o código"
          value={query}
          onFocus={() => activate(true)}
          onChange={(e) => change(e.target.value)}
          autoComplete="off"
        />
        {query && (
          <button
            aria-label="Limpiar búsqueda"
            onClick={() => {
              change("");
              input.current?.focus();
            }}
          >
            <X size={18} />
          </button>
        )}
      </div>
      {!query && actions}
      {saved.length > 0 && (
        <>
          <h3>Favoritos</h3>
          {saved.map((f) => (
            <div className={s.favorite} key={f.id}>
              <button onClick={() => repeat?.(f)}>
                <Star size={17} />
                {f.name} · {Math.round(f.kcal)} kcal
              </button>
              <button
                aria-label={"Quitar favorito " + f.name}
                disabled={busy}
                onClick={() => remove?.(f)}
              >
                <StarOff size={17} />
              </button>
            </div>
          ))}
        </>
      )}
      <h3 aria-live="polite">
        {!query
          ? "Alimentos frecuentes"
          : results.length
            ? "Resultados"
            : index === baseIndex && !failed
              ? "Buscando…"
              : "Sin coincidencias"}
      </h3>
      {failed && (
        <small role="status">
          No se cargaron las marcas.{" "}
          <button
            type="button"
            onClick={() => {
              activate(false);
              fail(false);
              requestAnimationFrame(() => activate(true));
            }}
          >
            Reintentar
          </button>
        </small>
      )}
      {key && !results.length && (failed || index !== baseIndex) && (
        <p>Prueba con menos palabras o con el nombre de la marca.</p>
      )}
      {results.slice(0, limit).map((item) => {
        const Icon = marker(item);
        return (
          <button
            key={item.barcode ?? item.fdc}
            type="button"
            className={s.result}
            onClick={() => choose(item)}
          >
            <i>
              <Icon size={21} />
            </i>
            <span>
              <b>{item.name}</b>
              <small>
                {item.brand
                  ? item.brand + " · "
                  : item.fdc
                    ? portions(item)?.[1] + " · "
                    : ""}
                {item.grams.toLocaleString("es-CL")} {item.unit}
              </small>
            </span>
            <strong>{estimatePortion(item, item.grams)?.kcal} kcal</strong>
            <ChevronRight size={16} />
          </button>
        );
      })}
      {key && results.length > limit && (
        <button className={s.back} onClick={() => show(limit + 12)}>
          Ver más resultados
        </button>
      )}
      {query && results.length === 0 && actions}
      {extras}
      <Source />
    </div>
  );
}
