"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Flame,
  RotateCcw,
  ScanLine,
} from "lucide-react";
import { breakfast, breakfastEstimate } from "@/domain/breakfast";
import { appPath } from "@/paths";
import s from "./landing.module.css";

export function CopyNumber({ phone }: { phone: string }) {
  const [message, setMessage] = useState("Copiar número");
  async function copy() {
    try {
      await navigator.clipboard.writeText(phone.replace(/ /g, ""));
      setMessage("Número copiado");
    } catch {
      setMessage("Selecciona el número para copiarlo");
    }
  }
  const [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  return (
    <div className={s.number}>
      {phone}
      {ready && (
        <button onClick={copy} aria-live="polite">
          <Copy size={15} aria-hidden="true" />
          {message}
        </button>
      )}
    </div>
  );
}

const portions = ["cuarto", "media", "entera"];
const labels = ["¼ de palta", "½ palta", "1 palta"];

function photo(name: string) {
  const base = appPath(`/desayuno/${name}`);
  return {
    src: `${base}-544.webp`,
    srcSet: `${base}-544.webp 544w, ${base}-1088.webp 1088w`,
    sizes: "(max-width: 760px) 66vw, (max-width: 1320px) 38vw, 510px",
  };
}

export function BreakfastStory({ children }: { children: ReactNode }) {
  const story = useRef<HTMLDivElement>(null);
  const [portion, choose] = useState(1);
  const [ready, enable] = useState(false);
  const [diary, showDiary] = useState(false);
  const [failed, setFailed] = useState(false);
  const meal = breakfastEstimate(portion);
  const question = breakfast.questions[0];

  useEffect(() => {
    enable(true);
    const node = story.current!;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    let frame = 0;
    function render() {
      frame = 0;
      const { top, height } = node.getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, -top / Math.max(height - innerHeight, 1)),
      );
      node.style.setProperty("--travel", String(motion.matches ? progress : 0));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && motion.matches) {
        window.addEventListener("scroll", schedule, { passive: true });
        schedule();
      } else window.removeEventListener("scroll", schedule);
    });
    function update() {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      observer.observe(node);
      schedule();
    }
    motion.addEventListener("change", update);
    window.addEventListener("resize", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", update);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div ref={story} className={s.story}>
      {children}
      <div className={s.stage} aria-hidden="true" data-diary={diary}>
        <div className={s.frame} data-plate>
          <div className={s.plate}>
            {portions.map((name, index) =>
              index === 1 || index === portion ? (
                <img
                  key={name}
                  alt=""
                  width={1088}
                  height={1088}
                  fetchPriority={index === 1 ? "high" : "auto"}
                  onError={() => {
                    if (index === portion) setFailed(true);
                  }}
                  {...photo(name)}
                  hidden={index !== portion || failed}
                />
              ) : null,
            )}
          </div>
          <span className={s.scan} />
          <span className={s.tag}>
            {labels[portion]}
            <svg viewBox="0 0 90 54" fill="none">
              <path d="M2 2h43l41 48" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="85" cy="49" r="4" fill="currentColor" />
            </svg>
          </span>
          <div className={s.readout}>
            <div>
              <ScanLine size={17} />
              {meal.name}
            </div>
            <strong>
              <Flame size={24} />
              {meal.kcal} <span>kcal</span>
            </strong>
          </div>
        </div>
      </div>
      <section className={s.example} id="ejemplo" data-particles="apple">
        <div className={s.demoHeading}>
          <h2>
            ¿Cuánta palta <br />
            <em>le pusiste?</em>
          </h2>
          {!failed && (
            <img
              className={s.mini}
              key={portion}
              alt=""
              width={112}
              height={112}
              {...photo(portions[portion])}
              onError={() => setFailed(true)}
            />
          )}
        </div>
        <p>
          La foto da una primera estimación. ¿Fue un cuarto de palta o media?
          Elige una cantidad y mira cuánto cambia el desayuno.
        </p>
        {ready && (
          <div
            role="group"
            className={s.choices}
            aria-label={question.question}
          >
            {question.options.map(({ label }, i) => (
              <button
                key={label}
                aria-pressed={portion === i}
                onClick={() => {
                  setFailed(false);
                  choose(i);
                  showDiary(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className={s.estimate} role="status" aria-atomic="true">
          <span>
            {diary ? "Diario de ejemplo · Desayuno" : "Estimación del desayuno"}
          </span>
          <strong>
            {diary && <Check size={18} aria-hidden="true" />}Tostada con{" "}
            {labels[portion]} <b>{meal.kcal} kcal</b>
          </strong>
          <span>
            {meal.protein} g de proteína · {meal.carbs} g de carbohidratos ·{" "}
            {meal.fat} g de grasa
          </span>
        </div>
        {ready && (
          <button className={s.preview} onClick={() => showDiary(!diary)}>
            {diary ? (
              <>
                Volver a probar <RotateCcw size={17} aria-hidden="true" />
              </>
            ) : (
              <>
                Ver en el diario de ejemplo{" "}
                <ArrowRight size={18} aria-hidden="true" />
              </>
            )}
          </button>
        )}
        <small>Es una simulación. No se guardan datos.</small>
      </section>
    </div>
  );
}
