import { adjust, type Estimate } from "./estimate";

export const breakfast = {
  meal: {
    name: "Tostada con palta",
    portion: "Una tostada con media palta",
    kcal: 260,
    protein: 6,
    carbs: 32,
    fat: 12,
  },
  questions: [
    {
      question: "¿Cuánta palta usaste?",
      options: [
        { label: "Un cuarto", kcal: -55, protein: -1, carbs: -2, fat: -5 },
        { label: "Media", kcal: 0, protein: 0, carbs: 0, fat: 0 },
        { label: "Una entera", kcal: 110, protein: 2, carbs: 4, fat: 10 },
      ],
    },
  ],
};

export function breakfastEstimate(index: number): Estimate {
  const { options } = breakfast.questions[0];
  const choice = options[index] ?? options[1];
  return adjust(breakfast.meal, [choice]) ?? breakfast.meal;
}
