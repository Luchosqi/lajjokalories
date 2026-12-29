export type Meal = {
  id: string;
  name: string;
  date: string;
  time: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};
export function summary(meals: readonly Meal[], date: string, goal: number) {
  if (!Number.isFinite(goal) || goal <= 0)
    throw new RangeError("Meta inválida");
  const entries = meals
    .filter((m) => m.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));
  const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const meal of entries) {
    for (const key of ["kcal", "protein", "carbs", "fat"] as const) {
      if (!Number.isFinite(meal[key]) || meal[key] < 0)
        throw new RangeError("Valor inválido");
      totals[key] += meal[key];
    }
  }
  return {
    entries,
    totals,
    balance: goal - totals.kcal,
    progress: Math.min(1, totals.kcal / goal),
  };
}
