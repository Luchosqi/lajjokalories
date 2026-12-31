import {
  ArrowDown,
  ArrowUpRight,
  Flame,
  Plus,
  Search,
  Moon,
  Activity,
  Utensils,
} from "lucide-react";
import { appPath } from "@/paths";
import { privateBeta } from "@/server/identity/beta";
import { BreakfastStory, CopyNumber } from "./story";
import { Catalog } from "../catalog";
import { FoodParticles } from "./particles";
import s from "./landing.module.css";

const price = "$2.000 CLP al mes";
const phone = "+56 9 4743 6748";
const intake = [1720, 1940, 1680, 2080, 1830, 1910, 1790];
const average = Math.round(
  intake.reduce((sum, n) => sum + n, 0) / intake.length,
);

function Contact() {
  const closed = privateBeta();
  const draft = closed
    ? `Hola Luis, me interesa LajjoKalories por ${price}. ¿Me avisas cuando se abran los cupos?`
    : `Hola Luis, quiero usar LajjoKalories por ${price}. ¿Cómo puedo comenzar?`;
  const contact = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(draft)}`;
  return (
    <a className={s.contact} href={contact} rel="noreferrer">
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        aria-hidden="true"
      >
        <path
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
          d="M4 17.1a9.6 9.6 0 1 1 3.2 3L2 21.7z"
        />
        <path
          fill="currentColor"
          d="M8 6.8c.6-.5 1.5-.4 1.7.1l1 2.4c.3.6-.5 1.2-1 1.8.6 1.4 2 2.6 3.5 3.2l1.2-1.3c.2-.2.5-.2.8-.1l2.3 1.1c.7.4.2 2.1-.7 2.7-3.7 2.7-13.3-6.2-8.8-9.9Z"
        />
      </svg>
      {closed ? "Consultar por WhatsApp" : "Pedir acceso por WhatsApp"}
    </a>
  );
}

const questions = [
  [
    "¿Tengo que saber de nutrición?",
    "Elige si quieres perder grasa o mantener tu peso. Con tus datos y tu rutina, la app estima cuántas calorías necesitas para mantener tu peso y te propone una meta según tu objetivo.",
  ],
  [
    "¿De dónde salen las calorías del buscador?",
    "Los alimentos básicos usan datos del USDA. Las marcas vienen de Open Food Facts, un catálogo que mantienen sus colaboradores. Compara las cifras con el envase. Si cambió la receta, puedes anotar los valores de la etiqueta.",
  ],
  [
    "¿Qué pasa si la IA se equivoca?",
    "La foto da una estimación. Puedes ajustar la porción, corregir el resultado o escribir tu comida. Antes de analizarla, la app te pide permiso para enviar la imagen a OpenRouter y al proveedor del modelo. El diario guarda los datos que confirmas, sin la foto.",
  ],
  [
    "¿Cuántos análisis puedo hacer?",
    "Puedes hacer hasta 10 intentos al día, sujetos al saldo compartido del servicio de IA. Si se agota, el buscador y el registro a mano siguen disponibles.",
  ],
  [
    "¿Puedo usar mi reloj o importar mis pesos?",
    "Puedes importar pesajes desde un archivo CSV o una exportación de Apple Salud. Registra actividad y sueño a mano o configura un atajo de iOS. Las calorías activas del reloj se muestran aparte y no aumentan tu meta.",
  ],
  [
    "¿Dónde puedo usar la app?",
    "Abre LajjoKalories en el navegador de tu computador, iPhone o Android. Usa la misma cuenta para consultar tu diario en otro dispositivo. No necesitas instalar nada.",
  ],
];

export function Landing({ signedIn }: { signedIn: boolean }) {
  const destination = appPath(signedIn ? "/diario" : "/acceso");
  const closed = privateBeta();
  return (
    <main className={s.page} id="inicio">
      <FoodParticles />
      <header className={s.header}>
        <a href="#inicio" className={s.brand}>
          <Flame aria-hidden="true" />
          LajjoKalories
        </a>
        <nav aria-label="Secciones">
          <a href="#ejemplo">Cómo funciona</a>
          <a href="#buscar">Buscador</a>
          <a href="#progreso">Progreso</a>
          <a href="#precio">Precio</a>
        </nav>
        <a className={s.login} href={destination}>
          {signedIn ? "Mi diario" : "Ingresar"}{" "}
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </header>
      <BreakfastStory>
        <div className={s.intro}>
          <span
            aria-hidden="true"
            data-particles="avocado"
            className={s.fruit}
          />
          <h1>
            ¿Qué comiste
            <br />
            <em>hoy?</em>
          </h1>
          <p>
            Sácale una foto al plato o busca lo que comiste por nombre. Elige la
            porción y mira cuántas calorías te quedan para el resto del día.
          </p>
          <div className={s.offer}>
            <a className={s.contact} href="#buscar">
              <Search size={20} aria-hidden="true" />
              Probar el buscador
            </a>
            <span>
              <strong>$2.000</strong> CLP al mes
              <span>{closed ? "Beta privada" : "Por invitación"}</span>
            </span>
          </div>
          <a className={s.jump} href="#ejemplo">
            <ArrowDown size={18} aria-hidden="true" />
            Ajustar la palta de la tostada
          </a>
        </div>
      </BreakfastStory>
      <section
        data-particles="barcode"
        className={s.progress + " " + s.finder}
        id="buscar"
      >
        <div>
          <h2>
            Busca el yogur <em>que compras siempre.</em>
          </h2>
          <p>
            Escribe la marca o los números del código de barras. Elige el
            producto y cambia la cantidad para ver cuánto aporta.
          </p>
          <p>
            Cuando lo agregues a tu diario, márcalo con la estrella. La próxima
            vez te aparecerá en favoritos.
          </p>
        </div>
        <div className={s.lookup}>
          <div className={s.caption}>
            Prueba el catálogo <span>Sin cuenta</span>
          </div>
          <Catalog preview />
        </div>
      </section>
      <section data-particles="flame" className={s.progress + " " + s.day}>
        <div>
          <h2>
            ¿Cuánto me queda <em>para la once?</em>
          </h2>
          <p>
            En este ejemplo, la meta es de 1.900 kcal. Si llevas 1.350 entre
            desayuno y almuerzo, te quedan 550 para la once o la cena.
          </p>
          <p>
            El reloj marca 320 kcal de actividad. Las ves aparte porque tu meta
            ya considera tu rutina.
          </p>
        </div>
        <div className={s.report}>
          <h3>
            Mi diario <span>Ejemplo</span>
          </h3>
          <div className={s.balance}>
            <div>
              <strong>550</strong>kcal restantes
            </div>
          </div>
          <dl>
            <dt>
              <Utensils />
              Desayuno
            </dt>
            <dd>450 kcal</dd>
            <dt>
              <Utensils />
              Almuerzo
            </dt>
            <dd>900 kcal</dd>
            <dt>
              <Activity />
              Actividad del reloj
            </dt>
            <dd>320 kcal</dd>
          </dl>
        </div>
      </section>
      <section data-particles="dumbbell" id="progreso" className={s.progress}>
        <div>
          <h2>
            El jueves, <em>2.080 kcal.</em>
          </h2>
          <p>
            Fue el día que más comiste. Aun así, el promedio semanal quedó en
            1.850 kcal al día, un poco por debajo de la meta.
          </p>
          <p>
            Puedes comparar tu peso y cintura con la semana anterior y revisar
            cuánto dormiste. Si ya guardas tus pesajes en Apple Salud, puedes
            importarlos.
          </p>
        </div>
        <div className={s.report}>
          <h3>
            Mi semana <span>Ejemplo</span>
          </h3>
          <div className={s.week}>
            {intake.map((kcal, i) => (
              <div key={i}>
                <b>{kcal}</b>
                <span style={{ height: (kcal / 2400) * 78 + "%" }} />
                {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"][i]}
              </div>
            ))}
          </div>
          <p>
            Promedio de {average.toLocaleString("es-CL")} kcal al día · Meta de
            1.900 kcal
          </p>
          <dl>
            <dt>Peso promedio</dt>
            <dd>72,4 kg</dd>
            <dt>Cintura</dt>
            <dd>84 cm</dd>
            <dt>
              <Moon />
              Sueño promedio
            </dt>
            <dd>7 h 30 min</dd>
          </dl>
        </div>
      </section>
      <section data-particles="heart" className={s.faq}>
        <h2>Antes de empezar</h2>
        <div>
          {questions.map(([title, answer]) => (
            <details key={title}>
              <summary>
                {title}
                <Plus size={21} aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section data-particles="leaf" id="precio" className={s.price}>
        <h2>
          $2.000 <em>CLP al mes</em>
        </h2>
        <p>
          {closed
            ? "La beta está cerrada. Escríbele a Luis Jaramillo Olate para que te avise cuando haya cupos."
            : "El acceso es por invitación. Escríbele a Luis Jaramillo Olate para coordinar el pago y recibir tu código."}
        </p>
        <Contact />
        <CopyNumber phone={phone} />
      </section>
      <footer className={s.footer}>
        <a href="#inicio" className={s.brand}>
          <Flame aria-hidden="true" />
          LajjoKalories
        </a>
        <a href={destination}>
          {signedIn
            ? "Mi diario"
            : closed
              ? "Ya tengo una cuenta"
              : "Ya tengo una invitación"}{" "}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <a href="/">Volver a LajjoLab</a>
      </footer>
    </main>
  );
}
