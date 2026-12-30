import { ArrowDown, ArrowUpRight, Flame, Plus } from "lucide-react";
import { appPath } from "@/paths";
import { privateBeta } from "@/server/identity/beta";
import { BreakfastStory, CopyNumber } from "./story";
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
    "Solo necesitas elegir tu objetivo y contar cómo es tu rutina. La app estima una meta diaria. Puedes revisarla sin calcular calorías, proteínas, grasas ni carbohidratos.",
  ],
  [
    "¿Qué pasa si la IA se equivoca?",
    "La foto da una estimación. Puedes ajustar la porción, corregir el resultado o escribir tu comida. Antes de analizarla, la app te pide permiso para enviar la imagen a OpenRouter y al proveedor del modelo. El diario guarda los datos que confirmas, sin la foto.",
  ],
  [
    "¿Cuántos análisis puedo hacer?",
    "Puedes hacer hasta 10 intentos al día, sujetos al saldo compartido del servicio de IA. Si se agota, puedes seguir registrando las comidas manualmente.",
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
      <header className={s.header}>
        <a href="#inicio" className={s.brand}>
          <Flame aria-hidden="true" />
          LajjoKalories
        </a>
        <nav aria-label="Secciones">
          <a href="#ejemplo">Cómo funciona</a>
          <a href="#progreso">Tu progreso</a>
          <a href="#precio">Precio</a>
        </nav>
        <a className={s.login} href={destination}>
          {signedIn ? "Mi diario" : "Ingresar"}{" "}
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </header>
      <BreakfastStory>
        <div className={s.intro}>
          <h1>
            Tus calorías,
            <br />
            <em>en una foto.</em>
          </h1>
          <p>
            Sácale una foto a tu comida. La IA estima las calorías y tú ajustas
            la porción antes de guardarla en tu diario.
          </p>
          <div className={s.offer}>
            <Contact />
            <span>
              <strong>$2.000</strong> CLP al mes
              <span>{closed ? "Beta privada" : "Por invitación"}</span>
            </span>
          </div>
          <small>
            Se abrirá un mensaje para Luis. Tú decides si lo envías.
          </small>
          <a className={s.jump} href="#ejemplo">
            <ArrowDown size={18} aria-hidden="true" />
            Prueba con este desayuno
          </a>
        </div>
      </BreakfastStory>
      <section id="progreso" className={s.progress}>
        <div>
          <h2>
            Una meta que <em>entiendes.</em>
          </h2>
          <p>
            ¿Quieres perder grasa o mantener tu peso? Cuéntanos cómo es tu
            semana y te proponemos cuánto comer. No tienes que calcular nada.
          </p>
          <p>
            El mantenimiento estima lo que gastas en un día habitual. Tu meta es
            lo que buscas comer. La actividad del reloj se muestra aparte.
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
          <p>Promedio de {average} kcal al día · Meta de 1900 kcal</p>
          <dl>
            <dt>Peso promedio</dt>
            <dd>72,4 kg</dd>
            <dt>Cintura</dt>
            <dd>84 cm</dd>
            <dt>Sueño promedio</dt>
            <dd>7 h 30 min</dd>
          </dl>
        </div>
      </section>
      <section className={s.faq}>
        <h2>¿Tienes dudas?</h2>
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
      <section id="precio" className={s.price}>
        <h2>
          $2.000 <em>CLP al mes</em>
        </h2>
        <p>
          {closed
            ? "Por ahora, la beta está cerrada. Escríbele a Luis Jaramillo Olate si quieres saber cuándo se abren nuevos cupos."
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
