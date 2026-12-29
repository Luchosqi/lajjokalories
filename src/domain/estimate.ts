import type { Meal } from "./diary";
export type Nutrition = Pick<Meal, "kcal" | "protein" | "carbs" | "fat">;
export type Estimate = Nutrition & { name: string; portion: string };
export type Choice = Nutrition & { label: string };
export function adjust(base: Estimate, choices: (Choice | undefined)[]) {
  const result = { ...base };
  for (const key of ["kcal", "protein", "carbs", "fat"] as const) {
    const factor = key === "kcal" ? 1 : 10;
    const value =
      Math.round(
        (base[key] + choices.reduce((total, c) => total + (c?.[key] ?? 0), 0)) *
          factor,
      ) / factor;
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > (key === "kcal" ? 20000 : 5000)
    )
      return null;
    result[key] = value;
  }
  return result;
}
export function scaleEstimate(meal: Estimate, portions: number) {
  if (!Number.isFinite(portions) || portions <= 0 || portions > 100)
    return null;
  return adjust(
    {
      ...meal,
      portion:
        portions === 1
          ? meal.portion
          : portions.toLocaleString("es-CL") + " × " + meal.portion,
      kcal: meal.kcal * portions,
      protein: meal.protein * portions,
      carbs: meal.carbs * portions,
      fat: meal.fat * portions,
    },
    [],
  );
}
