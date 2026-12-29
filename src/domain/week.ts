export type Day = {
  date: string;
  meals: number;
  kcal: number | null;
  protein: number | null;
  steps: number | null;
  waterMl: number | null;
  activeKcal: number | null;
  sleepMinutes: number | null;
};
export type Metric = Exclude<keyof Day, "date" | "meals">;
export function average(days: Day[], key: Metric) {
  const values = days.map((d) => d[key]).filter((n) => n !== null);
  return {
    count: values.length,
    mean: values.length
      ? values.reduce((a, b) => a + b, 0) / values.length
      : null,
  };
}
