import { z } from "zod";

const labels = {
  meal: "Comida",
  water: "Tomar agua",
  sleep: "Hora de dormir",
  weight: "Registrar peso",
};

const dateSchema = z.iso.date().refine((date) => !date.startsWith("0000"));
const remindersSchema = z.array(
  z.object({
    kind: z.enum(["meal", "water", "sleep", "weight"]),
    time: z.iso.time({ precision: -1 }),
  }),
);

export function calendarReminders(
  startDate: string,
  items: Array<{ kind: keyof typeof labels; time: string }>,
): string {
  const date = dateSchema.parse(startDate).replaceAll("-", "");
  const reminders = remindersSchema.parse(items);
  if (!reminders.length) return "";

  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LajjoKalories//Recordatorios//ES",
  ];
  const seen = new Set<string>();
  for (const { kind, time } of reminders) {
    const hour = time.replace(":", "");
    const uid = `${kind}-${hour}@lajjokalories.local`;
    if (seen.has(uid)) continue;
    seen.add(uid);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${date}T${hour}00`,
      "DURATION:PT5M",
      "RRULE:FREQ=DAILY",
      "CLASS:PRIVATE",
      "TRANSP:TRANSPARENT",
      `SUMMARY:${labels[kind]}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:PT0S",
      `DESCRIPTION:${labels[kind]}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR", ""].join("\r\n");
}
