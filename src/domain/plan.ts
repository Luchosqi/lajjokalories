import { energy, type Inputs } from "./energy";
export function suggestedPlan(input: Inputs, goal: "maintain" | "lean") {
  const estimate = energy(input);
  if (!estimate) return null;
  const kcal =
    goal === "lean" && estimate.definition
      ? estimate.definition
      : estimate.maintenance;
  // Illustration within adult AMDR ranges, adjustable before confirmation.
  const protein = Math.round((kcal * 0.2) / 4),
    fat = Math.round((kcal * 0.3) / 9);
  return {
    maintenance: estimate.maintenance,
    resting: estimate.resting,
    cut: kcal < estimate.maintenance,
    targets: {
      kcal,
      protein,
      fat,
      carbs: Math.round((kcal - protein * 4 - fat * 9) / 4),
    },
  };
}
