export type Inputs = {
  age: number;
  kg: number;
  cm: number;
  sex: "M" | "F";
  pal: number;
};
export function sleepGuide(age: number) {
  if (!Number.isInteger(age) || age < 18 || age > 120) return null;
  return age <= 60
    ? "7 horas o más"
    : age <= 64
      ? "7 a 9 horas"
      : "7 a 8 horas";
}
export function energy({ age, kg, cm, sex, pal }: Inputs) {
  if (
    !Number.isInteger(age) ||
    age < 19 ||
    age > 78 ||
    !(
      kg >= 30 &&
      kg <= 300 &&
      cm >= 120 &&
      cm <= 230 &&
      pal >= 1.4 &&
      pal <= 2.5
    ) ||
    !["M", "F"].includes(sex)
  )
    return null;
  const resting = 9.99 * kg + 6.25 * cm - 4.92 * age + (sex === "M" ? 5 : -161);
  const maintenance = Math.round(resting * pal);
  const example = Math.round(maintenance * 0.9);
  const bmi = kg / (cm / 100) ** 2;
  return {
    resting: Math.round(resting),
    maintenance,
    definition: bmi >= 20 && example >= 1500 ? example : null,
  };
}
