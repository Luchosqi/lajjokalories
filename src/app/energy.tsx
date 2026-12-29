"use client";
import { useState } from "react";
import { Check, ArrowLeft, ArrowRight, SlidersHorizontal } from "lucide-react";
import { sleepGuide, type Inputs } from "@/domain/energy";
import { suggestedPlan } from "@/domain/plan";
import type { Profile } from "./tracking";

const routines = [
  [1.4, "Paso casi todo el día sentado", "Hago poco ejercicio o camino poco."],
  [
    1.6,
    "Me muevo algunos días",
    "Trabajo sentado y salgo a caminar o entreno algunos días.",
  ],
  [1.8, "Me muevo bastante", "Camino mucho o entreno con frecuencia."],
  [
    2,
    "Mi día es muy físico",
    "Trabajo con esfuerzo físico y entreno intensamente.",
  ],
] as const;
export function Guide({
  profile,
  settings,
  submit,
  busy,
}: {
  profile: Profile | null;
  settings: Inputs | null;
  submit: (p: Profile, i: Inputs) => void;
  busy: boolean;
}) {
  const [step, go] = useState(0);
  const [goal, select] = useState<"lean" | "maintain">(
    profile &&
      settings &&
      profile.kcal === suggestedPlan(settings, "maintain")?.maintenance
      ? "maintain"
      : "lean",
  );
  const [pal, setPal] = useState(settings?.pal);
  const [details, setDetails] = useState<Inputs>();
  const [advanced, toggle] = useState(false);
  const plan = details && suggestedPlan(details, goal);
  const [name, setName] = useState(profile?.name ?? "");
  const [target, setTarget] = useState(profile?.targetKg ?? null);
  function next(index: number) {
    go(index);
    window.scrollTo({ top: 0 });
  }
  return (
    <section className="panel guide">
      <div className="title">
        <small>Paso {step + 1} de 3</small>
        <div className="dots">
          {[0, 1, 2].map((i) => (
            <i key={i} data-lit={i <= step} />
          ))}
        </div>
      </div>
      <div hidden={step !== 0}>
        <h2>¿Qué quieres conseguir?</h2>
        <p>Elige lo que más te importa. Nosotros hacemos los cálculos.</p>
        {(
          [
            [
              "lean",
              "Perder grasa y mantener músculo",
              "Quiero reducir mi cintura y que se noten más mis abdominales.",
            ],
            [
              "maintain",
              "Mantener mi peso",
              "Quiero comer lo suficiente para mi rutina sin buscar bajar de peso.",
            ],
          ] as const
        ).map(([id, title, copy]) => (
          <button
            className="choice"
            key={id}
            aria-pressed={goal === id}
            onClick={() => select(id)}
          >
            <span>
              <b>{title}</b>
              <small>{copy}</small>
            </span>
            {goal === id && <Check />}
          </button>
        ))}
        <button className="primary" onClick={() => next(1)}>
          Continuar <ArrowRight size={18} />
        </button>
      </div>
      <form
        hidden={step !== 1}
        onSubmit={(e) => {
          e.preventDefault();
          if (!pal) return;
          const data = new FormData(e.currentTarget);
          setName(String(data.get("name")).trim() || "Mi perfil");
          setTarget(data.get("target") ? Number(data.get("target")) : null);
          setDetails({
            age: Number(data.get("age")),
            kg: Number(data.get("kg")),
            cm: Number(data.get("cm")),
            pal,
            sex: data.get("sex") === "M" ? "M" : "F",
          });
          toggle(false);
          next(2);
        }}
      >
        <h2>Cuéntame sobre ti</h2>
        <p>
          Usa tu peso de hoy, aunque todavía no sepas a cuánto quieres llegar.
        </p>
        <label>
          Nombre (opcional)
          <input
            name="name"
            defaultValue={profile?.name}
            autoComplete="given-name"
            maxLength={100}
          />
        </label>
        <div className="pair">
          <label>
            Edad (años)
            <input
              name="age"
              type="number"
              inputMode="numeric"
              min="19"
              max="78"
              defaultValue={settings?.age}
              required
            />
          </label>
          <label>
            Sexo para el cálculo
            <select name="sex" defaultValue={settings?.sex ?? ""} required>
              <option value="" disabled>
                Elegir
              </option>
              <option value="F">Mujer</option>
              <option value="M">Hombre</option>
            </select>
          </label>
          <label>
            Estatura (cm)
            <input
              type="number"
              name="cm"
              inputMode="decimal"
              defaultValue={profile?.heightCm ?? settings?.cm}
              step=".1"
              min="120"
              max="230"
              required
            />
          </label>
          <label>
            Peso actual (kg)
            <input
              type="number"
              name="kg"
              inputMode="decimal"
              defaultValue={settings?.kg}
              min="30"
              max="300"
              step=".01"
              required
            />
          </label>
        </div>
        <label>
          Peso objetivo (opcional, kg)
          <input
            name="target"
            type="number"
            inputMode="decimal"
            step=".1"
            min="1"
            max="500"
            defaultValue={profile?.targetKg ?? ""}
            placeholder="Todavía no lo sé"
          />
        </label>
        <h3>¿Cómo es tu semana habitual?</h3>
        {routines.map(([value, title, copy]) => (
          <button
            type="button"
            key={value}
            className="choice"
            aria-pressed={pal === value}
            onClick={() => setPal(value)}
          >
            <span>
              <b>{title}</b>
              <small>{copy}</small>
            </span>
            {pal === value && <Check />}
          </button>
        ))}
        <p>
          Estimación para adultos de 19 a 78 años. No usar durante embarazo,
          lactancia o si necesitas una pauta clínica.
        </p>
        <button className="primary" disabled={!pal}>
          Ver mi propuesta <ArrowRight size={18} />
        </button>
      </form>
      {step === 2 && details && plan && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const targets = { ...plan.targets };
            if (advanced)
              for (const key of Object.keys(
                targets,
              ) as (keyof typeof targets)[])
                targets[key] = Number(data.get(key));
            submit(
              { name, heightCm: details.cm, targetKg: target, ...targets },
              details,
            );
          }}
        >
          <h2>Tu punto de partida</h2>
          <div className="proposal">
            <small>Meta diaria de comida</small>
            <strong>{plan.targets.kcal.toLocaleString("es-CL")} kcal</strong>
            <span>
              Mantenimiento estimado ·{" "}
              {plan.maintenance.toLocaleString("es-CL")} kcal
            </span>
          </div>
          <p>
            {plan.cut
              ? "La propuesta es comer un 10 % menos de lo que estimamos que gastas. Es un punto de partida, no una cifra exacta."
              : "La propuesta es mantener tu peso. Con estos datos no se aplica un recorte."}
          </p>
          {goal === "lean" && (
            <p>
              Para cuidar el músculo, combina entrenamiento de fuerza con una
              fuente de proteína en tus comidas. No puedes elegir de dónde
              pierdes grasa primero. Observa cómo cambian tu cintura y tu fuerza
              durante varias semanas.
            </p>
          )}
          <p>
            Tu actividad habitual ya está incluida. El reloj se muestra aparte
            para no contar dos veces el ejercicio.
          </p>
          <p>
            Para tu edad, intenta dormir {sleepGuide(details.age)} cada noche.
          </p>
          <button
            type="button"
            aria-expanded={advanced}
            onClick={() => toggle(!advanced)}
          >
            <SlidersHorizontal size={16} /> Ajustes avanzados
          </button>
          {advanced && (
            <div className="pair">
              {(
                [
                  ["kcal", "Energía (kcal)"],
                  ["protein", "Proteínas (g)"],
                  ["carbs", "Carbohidratos (g)"],
                  ["fat", "Grasas (g)"],
                ] as const
              ).map(([key, title]) => (
                <label key={key}>
                  {title}
                  <input
                    name={key}
                    type="number"
                    step=".1"
                    inputMode="decimal"
                    required
                    min="1"
                    max={key === "kcal" ? 20000 : 5000}
                    defaultValue={plan.targets[key]}
                  />
                </label>
              ))}
            </div>
          )}
          <button disabled={busy} className="primary">
            Guardar mi plan
          </button>
          <details>
            <summary>Cómo se calculó</summary>
            <p>
              Usamos la fórmula de{" "}
              <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/">
                Mifflin–St Jeor
              </a>{" "}
              para estimar el gasto en reposo ({plan.resting} kcal) y lo
              multiplicamos por tu nivel de{" "}
              <a href="https://www.niddk.nih.gov/bwp">actividad</a>. El reparto
              inicial es orientativo, con un 20 % de proteína, un 50 % de
              carbohidratos y un 30 % de grasa.{" "}
              <a href="https://www.cdc.gov/sleep/about/index.html">
                Guía de sueño
              </a>
              .
            </p>
          </details>
        </form>
      )}
      {step > 0 && (
        <button disabled={busy} onClick={() => next(step - 1)}>
          <ArrowLeft size={16} /> Volver
        </button>
      )}
    </section>
  );
}
