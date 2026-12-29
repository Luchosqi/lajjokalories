"use client";
import { useState } from "react";
import { Moon, Activity } from "lucide-react";
import { energy, sleepGuide } from "@/domain/energy";
export function Energy({ apply }: { apply: (kcal: number) => void }) {
  const [age, setAge] = useState(0);
  const [result, setResult] = useState<ReturnType<typeof energy>>(null);
  const [active, setActive] = useState("");
  const [error, setError] = useState(false);
  return (
    <details className="energy">
      <summary>
        <Activity size={18} /> Mantenimiento, definición y sueño
      </summary>
      <form
        onChange={() => {
          setResult(null);
          setError(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const value = energy({
            age,
            kg: Number(data.get("kg")),
            cm: Number(data.get("cm")),
            sex: data.get("sex") === "M" ? "M" : "F",
            pal: Number(data.get("pal")),
          });
          setResult(value);
          setError(!value);
        }}
      >
        <p>
          Estimación para adultos de 19 a 78 años. No usar durante embarazo o
          lactancia ni para ajustar una pauta clínica. Estos datos se usan solo
          en esta pantalla.
        </p>
        <div className="pair">
          <label>
            Edad (años)
            <input
              required
              type="number"
              min="18"
              max="120"
              onChange={(e) => setAge(Number(e.target.value))}
            />
          </label>
          <label>
            Sexo para la fórmula
            <select required name="sex" defaultValue="">
              <option value="" disabled>
                Elegir
              </option>
              <option value="F">Mujer</option>
              <option value="M">Hombre</option>
            </select>
          </label>
          <label>
            Peso (kg)
            <input
              required
              name="kg"
              type="number"
              step=".1"
              min="30"
              max="300"
            />
          </label>
          <label>
            Estatura (cm)
            <input
              required
              name="cm"
              type="number"
              step=".1"
              min="120"
              max="230"
            />
          </label>
        </div>
        {sleepGuide(age) && (
          <div className="sleep">
            <Moon size={18} />
            Sueño recomendado · {sleepGuide(age)} por noche
          </div>
        )}
        <label>
          Actividad habitual, incluido el gimnasio
          <select required name="pal" defaultValue="">
            <option value="" disabled>
              Elige tu rutina
            </option>
            <option value="1.4">Sedentaria</option>
            <option value="1.6">Ligera</option>
            <option value="1.8">Activa</option>
            <option value="2">Muy activa</option>
          </select>
        </label>
        <button className="primary">Estimar mantenimiento</button>
      </form>
      {error && (
        <p role="alert">La fórmula solo se aplica de los 19 a los 78 años.</p>
      )}
      {result && (
        <>
          <dl>
            <dt>Gasto en reposo</dt>
            <dd>{result.resting} kcal/día</dd>
            <dt>Mantenimiento estimado</dt>
            <dd>{result.maintenance} kcal/día</dd>
            <dt>Definición · ejemplo con 10 % menos</dt>
            <dd>
              {result.definition
                ? result.definition + " kcal/día"
                : "Sin sugerencia"}
            </dd>
          </dl>
          <p>
            El mantenimiento ya incluye tu actividad habitual. El ejemplo de
            definición es orientativo. Revisa la tendencia del peso y tu
            rendimiento antes de ajustar la ingesta.
          </p>
          <div className="modes">
            <button onClick={() => apply(result.maintenance)}>
              Usar mantenimiento
            </button>
            {result.definition && (
              <button onClick={() => apply(result.definition!)}>
                Usar ejemplo
              </button>
            )}
          </div>
          <small>Guarda tus objetivos en Perfil para conservar la meta.</small>
        </>
      )}
      <label>
        Calorías activas del reloj hoy (opcional)
        <input
          type="number"
          min="0"
          placeholder="Sin lectura"
          value={active}
          onChange={(e) => setActive(e.target.value)}
        />
      </label>
      <p>
        El reloj estima el gasto por movimiento. Esta lectura no se suma a tu
        presupuesto de comida.
      </p>
      <footer>
        <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/">Mifflin–St Jeor</a> ·{" "}
        <a href="https://www.niddk.nih.gov/bwp">Actividad</a> ·{" "}
        <a href="https://www.cdc.gov/sleep/about/index.html">Sueño</a>
      </footer>
    </details>
  );
}
