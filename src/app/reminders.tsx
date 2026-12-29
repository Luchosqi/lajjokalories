"use client";
import { useState } from "react";
import { calendarReminders } from "@/domain/reminders";
const choices = [
  ["meal", "Registrar comida", "13:30"],
  ["water", "Tomar agua", "11:00"],
  ["sleep", "Ir a dormir", "22:30"],
  ["weight", "Registrar peso", "08:00"],
] as const;
export function Reminders({ today }: { today: string }) {
  const [message, notify] = useState("");
  return (
    <details className="panel reminders">
      <summary>Recordatorios diarios</summary>
      <p>
        Elige horarios y abre el archivo en tu calendario. Las alertas dependen
        de los permisos del dispositivo.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const items = choices
            .filter(([kind]) => data.has(kind))
            .map(([kind]) => ({ kind, time: String(data.get(kind + "Time")) }));
          if (!items.length || items.some((i) => !i.time)) {
            notify("Marca un recordatorio y elige su hora.");
            return;
          }
          const link = document.createElement("a");
          const url = URL.createObjectURL(
            new Blob([calendarReminders(today, items)], {
              type: "text/calendar;charset=utf-8",
            }),
          );
          link.href = url;
          link.download = "lajjokalories.ics";
          document.body.append(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
          notify(
            "Importa el archivo una sola vez. Los cambios posteriores se hacen en tu calendario.",
          );
        }}
      >
        {choices.map(([kind, label, time]) => (
          <div className="pair" key={kind}>
            <label className="ingredient">
              <input type="checkbox" name={kind} />
              {label}
            </label>
            <input
              aria-label={"Hora de " + label.toLowerCase()}
              type="time"
              name={kind + "Time"}
              defaultValue={time}
            />
          </div>
        ))}
        <button className="primary">Descargar calendario</button>
        <p role="status">{message}</p>
      </form>
    </details>
  );
}
